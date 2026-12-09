<?php
/**
 * نظام الدعم الفني والمخازن — خادم المزامنة
 * يعمل على XAMPP (Apache + PHP + MySQL) دون أي إضافات.
 * الملف الوحيد الذي تحتاج تعديله هو config.php
 *
 * تحديث 2026-09: صلاحيات مطابقة للواجهة على الخادم، تغيير المستخدم كلمة مروره وملفه الشخصي،
 * عدم توقف المزامنة بسبب ملف أكبر من max_allowed_packet، إنشاء قاعدة البيانات تلقائياً،
 * وحماية مجلد المرفقات من الفتح المباشر.
 *
 * تحديث 2026-10 (الأداء والأمان):
 *  - التواجد (presence) في جدول مستقل عبر beat ولا يرفع رقم التغيير، فلا تسحبه كل الأجهزة كل بضع ثوانٍ.
 *  - lease: حجز ذري لمهام الصيانة الدورية حتى ينفذها جهاز واحد فقط.
 *  - pull: إصلاح فقدان سجلات حين تتجاوز دفعة واحدة (نفس رقم التغيير) حد الصفحة.
 *  - file: منع تنفيذ ملفات HTML/SVG المرفوعة داخل النظام (XSS)، وتخزين المرفقات مؤقتاً في المتصفح.
 *  - upload: لا يُستبدل ملف موجود برقم معرّف مكرر.
 *  - عدم كشف تفاصيل الأخطاء الداخلية للمتصفح، وتصفير عداد المحاولات الخاطئة بعد الدخول الناجح.
 *
 * تحديث 2026-10 (مئات المستخدمين في الوقت نفسه):
 *  - الموظف يستلم في المزامنة بياناته فقط (بلاغاته، إشعاراته، استفساراته، عهده) والقوائم المشتركة،
 *    بدل نسخة كاملة من قاعدة البيانات لكل جهاز.
 *  - localhost يُستبدل بـ 127.0.0.1 (في Windows يحاول IPv6 أولاً فيتأخر كل اتصال).
 *  - جدولا التواجد والحجوزات في الذاكرة (MEMORY) بلا كتابة على القرص.
 *  - ping خفيف، وإجراء diag للمشرف يقيس سرعة الخادم ويعرض الإعدادات الناقصة.
 *
 * تحديث 2026-10 (الاستبيانات والتقييم والردود الجاهزة):
 *  - الاستبيانات يديرها من يملك surveys.manage، ولا يُقبل رد إلا على استبيان منشور ضمن مدته وجمهوره.
 *  - رد واحد لكل مستخدم، ويُسجّل الخادم بنفسه أن المستخدم شارك (حتى في الاستبيان مجهول الهوية).
 *  - لا يرى أحد ردود غيره إلا من يدير الاستبيانات. svstats: نِسب مجمّعة للمشارك إن سُمح بها.
 *  - الردود الجاهزة العامة يعدّلها من يملك replies.manage، والخاصة لصاحبها فقط.
 */
declare(strict_types=1);
@ini_set('display_errors', '0');
error_reporting(E_ALL);
if (function_exists('mb_internal_encoding')) mb_internal_encoding('UTF-8');
function lc(string $s): string { return function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s); }
function cut(string $s, int $n): string { return function_exists('mb_substr') ? mb_substr($s, 0, $n, 'UTF-8') : substr($s, 0, $n); }

$CONFIG = require __DIR__ . '/config.php';

/* ضغط الردود (JSON يصغر 5 إلى 10 مرات) — لا يُطبق على تنزيل الملفات */
if (!in_array($_GET['a'] ?? '', ['file', 'backup_srv_get'], true) && function_exists('ob_gzhandler') && !ini_get('zlib.output_compression')) @ob_start('ob_gzhandler');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
if (!empty($CONFIG['allow_origin'])) {
  header('Access-Control-Allow-Origin: ' . $CONFIG['allow_origin']);
  header('Access-Control-Allow-Headers: Content-Type, X-Token');
  header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
}

set_exception_handler(function (Throwable $e): void {
  /* التفاصيل في سجل أخطاء Apache/PHP فقط، لا تُرسل للمتصفح */
  error_log('sqapa api: ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
  /* جدول مفقود (قاعدة أُعيد إنشاؤها أو استُرجعت فارغة): تُلغى علامة الإعداد فيُنشئ الطلب التالي الجداول فوراً بدل الانتظار 10 دقائق */
  if ($e instanceof PDOException && (string) $e->getCode() === '42S02') @unlink(setup_flag());
  if (!headers_sent()) { http_response_code(500); header('Content-Type: application/json; charset=utf-8'); }
  echo json_encode(['error' => 'خطأ في الخادم، راجع سجل الأخطاء'], JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
});

function out($data, int $code = 200): void { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); exit; }
function fail(string $msg, int $code = 400): void { out(['error' => $msg], $code); }
/** خطأ قاعدة بيانات أثناء عملية: التفاصيل (قد تحوي أسماء الجداول والاستعلام) في سجل أخطاء الخادم فقط، وللمتصفح رسالة عامة مع رمز الخطأ */
function fail_db(string $msg, Throwable $e): void {
  error_log('sqapa api: ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
  $n = $e instanceof PDOException ? (string) (($e->errorInfo[1] ?? '') ?: $e->getCode()) : '';
  fail($msg . ($n !== '' && $n !== '0' ? " (رمز $n)" : '') . '. التفاصيل في سجل أخطاء الخادم', 500);
}
/** سبب تعذّر الاتصال بقاعدة البيانات بلغة يفهمها المسؤول، دون نص الخطأ الخام (فيه اسم المستخدم والخادم) */
function db_hint(Throwable $e): string {
  $n = (int) (($e instanceof PDOException ? ($e->errorInfo[1] ?? 0) : 0) ?: $e->getCode());
  if ($n === 1045) return 'اسم مستخدم قاعدة البيانات أو كلمة مروره في config.php غير صحيحة';
  if (in_array($n, [2002, 2003, 2005, 2006], true)) return 'خادم MySQL لا يعمل، أو العنوان والمنفذ في config.php غير صحيحين';
  if (in_array($n, [1044, 1142, 1227], true)) return 'مستخدم قاعدة البيانات لا يملك صلاحية كافية على هذه القاعدة';
  return 'راجع سجل أخطاء الخادم' . ($n ? " (رمز $n)" : '');
}
function body(): array { $raw = file_get_contents('php://input'); if ($raw === '' || $raw === false) return []; $j = json_decode($raw, true); return is_array($j) ? $j : []; }
function now_ms(): int { return (int) round(microtime(true) * 1000); }
const DAY_MS = 86400000;

function db(): PDO {
  global $CONFIG; static $pdo = null;
  if ($pdo instanceof PDO) return $pdo;
  /* في Windows يُترجم localhost إلى IPv6 أولاً ثم يعود إلى IPv4، فيتأخر كل اتصال (قد يصل إلى ثانية كاملة لكل طلب) */
  $host = strtolower((string) $CONFIG['host']) === 'localhost' ? '127.0.0.1' : (string) $CONFIG['host'];
  $dsn = $CONFIG['dsn'] ?: sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $host, $CONFIG['port'], $CONFIG['database']);
  $opts = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false];
  try {
    $pdo = new PDO($dsn, $CONFIG['user'], $CONFIG['password'], $opts);
  } catch (PDOException $e) {
    /* قاعدة البيانات غير موجودة بعد: تُنشأ تلقائياً في أول تشغيل */
    if (empty($CONFIG['dsn']) && (int) ($e->errorInfo[1] ?? 0) === 1049) {
      try {
        $root = new PDO(sprintf('mysql:host=%s;port=%d;charset=utf8mb4', $host, $CONFIG['port']), $CONFIG['user'], $CONFIG['password'], $opts);
        $root->exec('CREATE DATABASE IF NOT EXISTS `' . str_replace('`', '', $CONFIG['database']) . '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
        $pdo = new PDO($dsn, $CONFIG['user'], $CONFIG['password'], $opts);
      } catch (Throwable $e2) { error_log('sqapa api: ' . $e2->getMessage()); fail('تعذر إنشاء قاعدة البيانات: ' . db_hint($e2), 500); }
    } else { error_log('sqapa api: ' . $e->getMessage()); fail('تعذر الاتصال بقاعدة البيانات: ' . db_hint($e), 500); }
  }
  $pdo->exec("SET SESSION sql_mode='STRICT_ALL_TABLES'");
  return $pdo;
}

/** أقصى حجم لسجل واحد تقبله MySQL (إعداد max_allowed_packet، وقيمته في XAMPP الافتراضي 1 ميجابايت فقط) */
function max_doc_bytes(): int {
  static $n = null;
  if ($n === null) { $n = (int) db()->query('SELECT @@max_allowed_packet')->fetchColumn(); }
  return max(200000, $n - 65536);
}

/** علامة «الجداول جاهزة» لهذا الملف وهذه القاعدة معاً: تغيير القاعدة في config.php يعيد الإعداد فوراً */
function setup_flag(): string {
  global $CONFIG;
  return sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'sqapa_setup_' . md5(__FILE__ . '|' . ($CONFIG['dsn'] ?? '') . '|' . ($CONFIG['host'] ?? '') . '|' . ($CONFIG['port'] ?? '') . '|' . ($CONFIG['database'] ?? ''));
}

function setup(): void {
  /* الفحص الكامل مرة كل 10 دقائق فقط، لا مع كل طلب */
  $flag = setup_flag();
  /* العلامة تحمل رقم إصدار الجداول: ترقية الملف تُنشئ الجداول الجديدة فوراً دون انتظار انتهاء المدة */
  if (is_file($flag) && time() - filemtime($flag) < 600 && @file_get_contents($flag) === 'v8') return;
  $pdo = db();
  /* رفع الحدود تلقائياً إن سمحت صلاحيات المستخدم (حساب root في XAMPP يسمح). تسري حتى إعادة تشغيل MySQL */
  try { if ((int) $pdo->query('SELECT @@global.max_allowed_packet')->fetchColumn() < 67108864) $pdo->exec('SET GLOBAL max_allowed_packet = 67108864'); } catch (Throwable $e) { /* يلزم تعديل my.ini يدوياً */ }
  /* ذاكرة القاعدة: قيمة XAMPP الافتراضية 16 ميجابايت فقط، فتُقرأ البيانات من القرص في كل طلب */
  try { if ((int) $pdo->query('SELECT @@global.innodb_buffer_pool_size')->fetchColumn() < 268435456) $pdo->exec('SET GLOBAL innodb_buffer_pool_size = 268435456'); } catch (Throwable $e) { /* يلزم تعديل my.ini يدوياً */ }
  /* ألف مستخدم: القيمة الافتراضية 151 اتصالاً تنفد عند الذروة فتظهر أخطاء Too many connections،
     وكل طلب يفتح اتصالاً ويغلقه فيُعاد استخدام خيوط MySQL بدل إنشائها كل مرة */
  try { if ((int) $pdo->query('SELECT @@global.max_connections')->fetchColumn() < 1000) $pdo->exec('SET GLOBAL max_connections = 1000'); } catch (Throwable $e) { /* يلزم تعديل my.ini يدوياً */ }
  try { if ((int) $pdo->query('SELECT @@global.thread_cache_size')->fetchColumn() < 128) $pdo->exec('SET GLOBAL thread_cache_size = 128'); } catch (Throwable $e) { /* يلزم تعديل my.ini يدوياً */ }
  $ready = false;
  try { $pdo->query('SELECT 1 FROM counters LIMIT 1'); $ready = true; } catch (Throwable $e) { /* أول تشغيل: إنشاء الجداول */ }
  if ($ready) { setup_v4($pdo); if (setup_v6($pdo) && setup_v7($pdo) && setup_v8($pdo)) @file_put_contents($flag, 'v8'); return; }
  $pdo->exec("CREATE TABLE IF NOT EXISTS docs (
    store VARCHAR(40) NOT NULL,
    doc_id VARCHAR(120) NOT NULL,
    rev BIGINT UNSIGNED NOT NULL,
    updated_at BIGINT NOT NULL,
    deleted TINYINT(1) NOT NULL DEFAULT 0,
    data LONGTEXT NOT NULL,
    PRIMARY KEY (store, doc_id),
    KEY idx_rev (rev)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  $pdo->exec("CREATE TABLE IF NOT EXISTS counters (
    name VARCHAR(40) NOT NULL PRIMARY KEY,
    value BIGINT UNSIGNED NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  $pdo->exec("CREATE TABLE IF NOT EXISTS sessions (
    token CHAR(64) NOT NULL PRIMARY KEY,
    user_id VARCHAR(120) NOT NULL,
    created BIGINT NOT NULL,
    expires BIGINT NOT NULL,
    agent VARCHAR(190) NULL,
    KEY idx_user (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  $pdo->exec("CREATE TABLE IF NOT EXISTS files (
    id VARCHAR(120) NOT NULL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(120) NOT NULL,
    size INT UNSIGNED NOT NULL,
    created BIGINT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  $pdo->prepare("INSERT IGNORE INTO counters (name, value) VALUES ('rev', 0)")->execute();
  setup_v4($pdo);
  setup_v6($pdo);
  setup_v7($pdo);
  setup_v8($pdo);
  @file_put_contents($flag, 'v8');
}

/** الإصدار 6: كلمات المرور المحفوظة نصاً صريحاً (استيراد «الرقم العسكري» أو النظام القديم) تُجزّأ فوراً،
    ومن كانت كلمة مروره رقمه العسكري يُلزم بتغييرها عند الدخول. تكتمل الترقية إلى 100 ألف تكرار عند أول دخول */
function setup_v6(PDO $pdo): bool {
  $rows = $pdo->query("SELECT doc_id, data FROM docs WHERE store = 'users' AND deleted = 0 AND data LIKE '%plain%'")->fetchAll();
  foreach ($rows as $r) {
    $u = json_decode((string) $r['data'], true); if (!is_array($u)) continue;
    $p = is_array($u['pass'] ?? null) ? $u['pass'] : [];
    if (($p['algo'] ?? '') !== 'legacy' || ($p['kind'] ?? 'plain') !== 'plain') continue;
    $plain = (string) ($p['value'] ?? ''); $salt = random_bytes(16);
    $u['pass'] = ['algo' => 'pbkdf2-sha256', 'iter' => 10000, 'salt' => bin2hex($salt), 'hash' => bin2hex(hash_pbkdf2('sha256', $plain, $salt, 10000, 32, true))];
    if (pw_force() && trim((string) ($u['militaryNo'] ?? '')) !== '' && trim((string) $u['militaryNo']) === $plain && !is_sys_account($u, (string) $r['doc_id'])) $u['mustChangePassword'] = 1;
    $rev = bump_rev();
    $pdo->prepare("UPDATE docs SET rev = ?, updated_at = ?, data = ? WHERE store = 'users' AND doc_id = ?")->execute([$rev, now_ms(), json_encode($u, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE), $r['doc_id']]);
  }
  return true;
}

/** الإصدار 7: لا قفل للحسابات. سجلات القفل القديمة (meta/lock:*) تُحذف مرة واحدة ويُزال أثرها من الأجهزة بالمزامنة */
function setup_v7(PDO $pdo): bool {
  /* عمود الدور في جدول التواجد (بيانات مؤقتة في الذاكرة: يُعاد إنشاؤه) حتى تُصفّى قائمة الموظف في SQL */
  $col = $pdo->query("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'presence' AND COLUMN_NAME = 'role'")->fetchColumn();
  if (!(int) $col) { $pdo->exec('DROP TABLE IF EXISTS presence'); setup_v4($pdo); }
  $n = (int) $pdo->query("SELECT COUNT(*) FROM docs WHERE store = 'meta' AND deleted = 0 AND doc_id LIKE 'lock:%'")->fetchColumn();
  if ($n > 0) { $rev = bump_rev(); $pdo->prepare("UPDATE docs SET deleted = 1, data = '{}', rev = ?, updated_at = ? WHERE store = 'meta' AND deleted = 0 AND doc_id LIKE 'lock:%'")->execute([$rev, now_ms()]); }
  return true;
}

/** الإصدار 8: صاحب كل مرفق (من رفعه) حتى لا ينزّل الموظف إلا مرفقاته ومرفقات بلاغاته */
function setup_v8(PDO $pdo): bool {
  $col = $pdo->query("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'files' AND COLUMN_NAME = 'owner'")->fetchColumn();
  if (!(int) $col) $pdo->exec("ALTER TABLE files ADD COLUMN owner VARCHAR(120) NOT NULL DEFAULT ''");
  return true;
}

/** جداول الإصدار 4: التواجد وحجوزات المهام (لا تمر بسجل التغييرات) */
function setup_v4(PDO $pdo): void {
  /* بيانات مؤقتة بطبيعتها: في الذاكرة (MEMORY) بلا كتابة على القرص مع كل نبضة. تُفرغ عند إعادة تشغيل MySQL ولا ضرر */
  $tables = [
    'presence' => "CREATE TABLE IF NOT EXISTS presence (user_id VARCHAR(120) NOT NULL PRIMARY KEY, at BIGINT NOT NULL, role VARCHAR(30) NOT NULL DEFAULT '', data VARCHAR(600) NOT NULL, KEY idx_at (at)) ENGINE=MEMORY DEFAULT CHARSET=utf8mb4",
    'leases' => "CREATE TABLE IF NOT EXISTS leases (name VARCHAR(120) NOT NULL PRIMARY KEY, holder CHAR(32) NOT NULL, expires_at BIGINT NOT NULL) ENGINE=MEMORY DEFAULT CHARSET=utf8mb4",
  ];
  foreach ($tables as $t => $ddl) {
    $st = $pdo->prepare("SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?");
    $st->execute([$t]);
    $eng = $st->fetchColumn();
    if ($eng !== false && strcasecmp((string) $eng, 'MEMORY') !== 0) $pdo->exec("DROP TABLE `$t`");
    try { $pdo->exec($ddl); } catch (Throwable $e) { $pdo->exec(str_replace('ENGINE=MEMORY', 'ENGINE=InnoDB', $ddl)); }
  }
}

const PRESENCE_TTL = 150000;

/* ── الاستبيانات ── */
function survey_doc(string $sid): ?array {
  if ($sid === '') return null;
  $d = doc_get('surveys', $sid);
  if (!$d || !empty($d['deleted'])) return null;
  $s = json_decode($d['data'], true);
  return is_array($s) ? $s : null;
}
function survey_in_audience(array $s, array $u): bool {
  $a = is_array($s['audience'] ?? null) ? $s['audience'] : [];
  $roles = (array) ($a['roles'] ?? []); $deps = (array) ($a['departments'] ?? []); $users = (array) ($a['users'] ?? []);
  if (in_array((string) ($u['id'] ?? ''), $users, true)) return true;
  if ($users && !$roles && !$deps) return false;
  return (!$roles || in_array($u['role'] ?? '', $roles, true)) && (!$deps || in_array((string) ($u['departmentId'] ?? ''), $deps, true));
}
function survey_like(string $sid): string { return addcslashes($sid, '\\%_') . ':%'; }
function survey_marks_count(string $sid): int {
  $st = db()->prepare("SELECT COUNT(*) FROM docs WHERE store = 'surveyMarks' AND deleted = 0 AND doc_id LIKE ?");
  $st->execute([survey_like($sid)]);
  return (int) $st->fetchColumn();
}
/** هل يُقبل رد هذا المستخدم الآن؟ منشور، ظاهر، ضمن المدة والجمهور، ولم يصل حد المشاركات */
function survey_open_for(?array $s, array $u, bool $edit = false): bool {
  if (!$s || ($s['status'] ?? '') !== 'live' || !empty($s['hidden'])) return false;
  $t = now_ms();
  if (!empty($s['startAt']) && $t < (int) $s['startAt']) return false;
  if (!empty($s['endAt']) && $t > (int) $s['endAt'] + 5 * 60000) return false;
  if (!survey_in_audience($s, $u)) return false;
  if ($edit) return !empty($s['allowEdit']) && empty($s['anonymous']);
  if (!empty($s['maxResponses']) && survey_marks_count((string) ($s['id'] ?? '')) >= (int) $s['maxResponses']) return false;
  return true;
}
/** من يرى ردود الآخرين وتسجيلات المشاركة: مدير الاستبيانات فقط */
function survey_private_rows(array $rows, array $user): array {
  if (can($user, 'surveys.manage')) return $rows;
  $me = (string) ($user['id'] ?? '');
  return array_values(array_filter($rows, fn($r) => !in_array($r['store'], ['surveyResponses', 'surveyMarks'], true) || (int) $r['deleted'] || (string) (($r['_d'] ?? [])['userId'] ?? '') === $me));
}

/*
 * نطاق المزامنة: الموظف (بلا صلاحيات إضافية) لا يحتاج إلا بياناته والقوائم المشتركة.
 * كان كل جهاز يستلم نسخة كاملة من قاعدة البيانات (كل البلاغات والمحادثات والإشعارات وسجل النشاط)،
 * فتكبر قاعدة كل جهاز بلا حد ويعيد كل جهاز رسم صفحاته مع كل تغيير في أي مكان.
 */
const SELF_SKIP = ['activity', 'worklog', 'workFolders', 'workItems', 'movements', 'stock', 'deptStock', 'unitStock', 'workstations', 'backups', 'handles', 'extmaint', 'mtrack', 'vault', 'noteGroups', 'noteReads', 'leaves', 'accessCards'];
/*
 * الموظف الذي مُنح صلاحيات إضافية: ما تحتاجه صلاحياته من الجداول كاملاً، وبقية البيانات له وحده كأي موظف.
 * كان يُعامل كالفنيين فيستلم جهازه بلاغات الجميع واستفساراتهم وإشعاراتهم وسجل النشاط، ولو مُنح صلاحية صغيرة مثل كتابة المقالات.
 */
function pull_full(array $u): array {
  $full = [];
  $grant = function (array $perms, array $stores) use ($u, &$full) { if (can_any($u, $perms)) foreach ($stores as $s) $full[$s] = 1; };
  $grant(['tickets.all', 'tickets.work', 'tickets.manage', 'reports'], ['tickets', 'ticketEvents', 'attachments']);
  $grant(['chat.answer', 'tickets.work', 'reports'], ['chats', 'chatMsgs']);
  $grant(['activity'], ['activity']);
  $grant(['worklog', 'worklog.all', 'works', 'reports'], ['worklog', 'workFolders', 'workItems']);
  $grant(array_merge(INV_PERMS, ['inventory.read', 'extmaint.read', 'reports']), ['stock', 'deptStock', 'unitStock', 'workstations', 'deptLends', 'movements', 'vouchers', 'maintenance', 'loans', 'assets']);
  $grant(['extmaint.read', 'extmaint.manage'], ['extmaint']);
  /* قسم الإرسال إلى الصيانة: لمن منحه المشرف العرض أو الإدارة */
  $grant(['mtrack.read', 'mtrack.manage'], ['mtrack']);
  /* صيانة الأجهزة: البحث بالرقم التسلسلي في كل الوحدات، وسجل الصيانة كله */
  $grant(['maint.work'], ['maintenance', 'assets']);
  $grant(['vault.read', 'vault.manage'], ['vault', 'noteGroups', 'noteReads']);
  $grant(['leaves', 'leaves.manage'], ['leaves']);
  /* بطاقات الدخول والخروج الصادرة: لمن يصدرها أو يدير قسمها */
  $grant(['cards', 'cards.manage'], ['accessCards']);
  $grant(['surveys.manage', 'reports'], ['surveyResponses', 'surveyMarks']);
  $grant(['org.manage'], ['orgLog']);
  return $full;
}
/** من يستلم كل البيانات: المشرف، ومن يملك الإعدادات أو النسخ الاحتياطي (النسخة تشمل كل شيء) */
function pull_everything(array $u): bool { return is_sup($u) || can_any($u, ['settings', 'backup.manage']); }
/*
 * سندات الموظف: يرى الموظف السندات الصادرة باسمه (صرف، إعارة، نقل، استبدال، إرجاع) ما لم يغلقها المشرف.
 * الإعداد في meta/vselfcfg، ويُضاف «+v» إلى نطاق المزامنة حين تكون مفتوحة: تغيُّر النطاق يجعل جهاز الموظف
 * يمسح الجداول المقيدة ويسحبها من جديد، فتصله سنداته القديمة عند الفتح، وتُزال من جهازه عند الإغلاق.
 */
function vself_on(): bool {
  static $on = null; if ($on !== null) return $on;
  $r = doc_get('meta', 'vselfcfg');
  $d = $r && !(int) $r['deleted'] ? (json_decode((string) $r['data'], true) ?: []) : [];
  $v = is_array($d['value'] ?? null) ? $d['value'] : [];
  return $on = (int) ($v['off'] ?? 0) !== 1;
}
/** موظف بلا صلاحيات إضافية (حدود الطلب الواحد للموظفين) */
function self_plain(array $u): bool { return ($u['role'] ?? '') === 'department' && !pull_everything($u) && empty($u['extraPerms']); }
function sync_scope(array $u): string {
  if (($u['role'] ?? '') !== 'department' || pull_everything($u)) return 'all';
  $v = vself_on() ? '+v' : '';
  if (empty($u['extraPerms'])) return 'self' . $v;
  $f = array_keys(pull_full($u)); sort($f);
  return 'self:' . implode(',', $f) . $v;
}
function is_self_scope(string $scope): bool { return strpos($scope, 'self') === 0; }
/** شرط SQL لنطاق الموظف: يستبعد في قاعدة البيانات نفسها ما لا يخصه، فلا يُنقل ولا يُفك في PHP. $full: جداول تصله كاملة بصلاحياته */
function self_sql(array $u, array $full = []): array {
  $skip = implode(',', array_map(fn($x) => db()->quote($x), array_values(array_diff(SELF_SKIP, array_keys($full)))));
  $j = fn(string $f) => "JSON_UNQUOTE(JSON_EXTRACT(data, '$.$f'))";
  $me = (string) ($u['id'] ?? ''); $dep = (string) ($u['departmentId'] ?? '');
  $own = fn(string $store) => empty($full[$store]);
  $cond = " AND (deleted = 1 OR (store NOT IN ($skip)"; $args = [];
  $add = function (bool $on, string $sql, array $a) use (&$cond, &$args) { if ($on) { $cond .= " AND ($sql)"; array_push($args, ...$a); } };
  $add($own('tickets'), "store <> 'tickets' OR {$j('requesterId')} = ?", [$me]);
  $add(true, "store <> 'notifications' OR {$j('userId')} = ?", [$me]);
  $add($own('chats'), "store <> 'chats' OR {$j('userId')} = ?", [$me]);
  $add($own('loans'), "store <> 'loans' OR {$j('borrowerId')} = ?", [$me]);
  $add($own('deptLends'), "store <> 'deptLends' OR {$j('holderId')} = ?", [$me]);
  $add($own('assets'), "store <> 'assets' OR {$j('holderId')} = ? OR {$j('departmentId')} = ?", [$me, $dep === '' ? "\0" : $dep]);
  $add($own('surveyResponses'), "store NOT IN ('surveyResponses', 'surveyMarks') OR {$j('userId')} = ?", [$me]);
  $add(true, "store <> 'replies' OR {$j('scope')} = 'all' OR {$j('userId')} = ?", [$me]);
  $add($own('orgLog'), "store <> 'orgLog' OR {$j('userId')} = ?", [$me]);
  /* السندات: ما صدر باسم الموظف فقط، وإن أغلقها المشرف فلا شيء */
  if (vself_on()) $add($own('vouchers'), "store <> 'vouchers' OR {$j('holderId')} = ?", [$me]);
  else $add($own('vouchers'), "store <> 'vouchers'", []);
  /* سجل صيانة جهاز: يصل الموظف إن كان مستلمه المعيَّن أو حائز الجهاز حين دخل الصيانة، ليتابعه ويؤكد استلامه */
  $add($own('maintenance'), "store <> 'maintenance' OR {$j('receiverId')} = ? OR {$j('fromHolderId')} = ?", [$me, $me]);
  return [$cond . '))', $args];
}
/** ملّاك سجلات أب (بلاغ أو استفسار) لمعرفة من يرى السجلات التابعة لها */
function owners_of(string $store, array $ids, string $field, array $known): array {
  $out = [];
  foreach ($ids as $id) if (isset($known[$id])) $out[$id] = $known[$id];
  $need = array_values(array_diff($ids, array_keys($out)));
  foreach (array_chunk($need, 500) as $chunk) {
    $st = db()->prepare("SELECT doc_id, data FROM docs WHERE store = ? AND doc_id IN (" . implode(',', array_fill(0, count($chunk), '?')) . ")");
    $st->execute(array_merge([$store], $chunk));
    foreach ($st->fetchAll() as $r) { $d = json_decode($r['data'], true); $out[$r['doc_id']] = is_array($d) ? (string) ($d[$field] ?? '') : ''; }
  }
  return $out;
}
/** يُبقي من دفعة السحب ما يخص الموظف فقط. $rows: صفوف فيها '_d' (البيانات بعد فك JSON) */
function visible_rows(array $rows, array $u, array $full = []): array {
  $me = (string) ($u['id'] ?? ''); $dep = (string) ($u['departmentId'] ?? '');
  $tKnown = []; $cKnown = []; $tNeed = []; $cNeed = [];
  foreach ($rows as $r) {
    $d = $r['_d'];
    if (!is_array($d)) continue;
    if ($r['store'] === 'tickets') $tKnown[$r['doc_id']] = (string) ($d['requesterId'] ?? '');
    elseif ($r['store'] === 'chats') $cKnown[$r['doc_id']] = (string) ($d['userId'] ?? '');
    elseif ($r['store'] === 'ticketEvents' || $r['store'] === 'attachments') $tNeed[(string) ($d['ticketId'] ?? '')] = 1;
    elseif ($r['store'] === 'chatMsgs') $cNeed[(string) ($d['chatId'] ?? '')] = 1;
  }
  $tOwn = $tNeed ? owners_of('tickets', array_keys($tNeed), 'requesterId', $tKnown) : [];
  $cOwn = $cNeed ? owners_of('chats', array_keys($cNeed), 'userId', $cKnown) : [];
  $out = [];
  foreach ($rows as $r) {
    $st = $r['store']; $d = $r['_d'];
    if (in_array($st, SELF_SKIP, true) && empty($full[$st])) continue;
    /* حذف سجل: لا بيانات لمعرفة صاحبه، ويُرسل (لا ضرر من حذف ما ليس عند الجهاز) */
    if ((int) $r['deleted'] || !is_array($d)) { $out[] = $r; continue; }
    if (!empty($full[$st])) { $out[] = $r; continue; }
    switch ($st) {
      case 'meta': $k = (string) ($d['key'] ?? $r['doc_id']); $ok = strpos($k, 'lock:') !== 0 && strpos($k, 'presence:') !== 0; break;
      case 'tickets': $ok = (string) ($d['requesterId'] ?? '') === $me; break;
      /* الملاحظات الداخلية وملاحظات التسليم للفنيين وحدهم: كانت الواجهة تخفيها عن مقدم البلاغ، لكنها تصل جهازه وتُقرأ من قاعدته */
      case 'ticketEvents': $ok = ($tOwn[(string) ($d['ticketId'] ?? '')] ?? '') === $me && empty($d['internal']); break;
      case 'attachments': $ok = ($tOwn[(string) ($d['ticketId'] ?? '')] ?? '') === $me; break;
      case 'notifications': $ok = (string) ($d['userId'] ?? '') === $me; break;
      case 'chats': $ok = (string) ($d['userId'] ?? '') === $me; break;
      case 'chatMsgs': $ok = ($cOwn[(string) ($d['chatId'] ?? '')] ?? '') === $me; break;
      case 'loans': $ok = (string) ($d['borrowerId'] ?? '') === $me; break;
      case 'deptLends': $ok = (string) ($d['holderId'] ?? '') === $me; break;
      case 'assets': $ok = (string) ($d['holderId'] ?? '') === $me || ($dep !== '' && (string) ($d['departmentId'] ?? '') === $dep); break;
      case 'surveyResponses': case 'surveyMarks': $ok = (string) ($d['userId'] ?? '') === $me; break;
      /* الردود الخاصة لا تصل إلا لصاحبها */
      case 'replies': $ok = ($d['scope'] ?? '') === 'all' || (string) ($d['userId'] ?? '') === $me; break;
      case 'orgLog': $ok = (string) ($d['userId'] ?? '') === $me; break;
      case 'vouchers': $ok = vself_on() && (string) ($d['holderId'] ?? '') === $me; break;
      case 'maintenance': $ok = (string) ($d['receiverId'] ?? '') === $me || (string) ($d['fromHolderId'] ?? '') === $me; break;
      default: $ok = true;
    }
    if ($ok) $out[] = $r;
  }
  return $out;
}
/** الفنيون والإداريون وشاشات العرض: إشعارات غيرهم لا تقرؤها أي صفحة، وسجل النشاط لمن يملك «سجل النشاط» */
function staff_rows(array $rows, array $u): array {
  if (pull_everything($u)) return $rows;
  $me = (string) ($u['id'] ?? ''); $acts = can($u, 'activity');
  return array_values(array_filter($rows, function ($r) use ($me, $acts) {
    if ((int) $r['deleted'] || !is_array($r['_d'])) return true;
    if ($r['store'] === 'notifications') return (string) ($r['_d']['userId'] ?? '') === $me;
    if ($r['store'] === 'activity' && !$acts) return (string) ($r['_d']['userId'] ?? '') === $me;
    return true;
  }));
}
/** قسم الإرسال إلى الصيانة: يصل من منحه المشرف العرض أو الإدارة فقط (الفنيون والإداريون يستلمون كل الجداول عادة).
    ما لا يحق للحساب يُرسل له حذفاً، فيُمسح من جهازه إن كان عنده من قبل سحب الصلاحية */
function mtrack_rows(array $rows, array $u): array {
  /* من يستلم كل البيانات (المشرف، والإعدادات، والنسخ الاحتياطي) يستلمه أيضاً: النسخة الاحتياطية من الجهاز تشمل كل شيء */
  if (pull_everything($u) || can_any($u, ['mtrack.read', 'mtrack.manage'])) return $rows;
  foreach ($rows as $i => $r) if ($r['store'] === 'mtrack' && !(int) $r['deleted']) { $rows[$i]['deleted'] = 1; $rows[$i]['_d'] = null; }
  return $rows;
}
/* ── الملاحظات: من يرى كل ملاحظة ──
   الخاصة لكاتبها وحده. «الجميع» لكل من يملك الاطلاع على الملاحظات. «المحددون» لمن اختارهم الكاتب بالاسم أو بالدور أو بمجموعة.
   القديمة («مشتركة» قبل الجولة 37) تبقى لمن كان يراها: المشرفون والإداريون ومن مُنح الاطلاع بالاسم، فلا يتسع من يراها حين صارت
   الملاحظات متاحة للفنيين افتراضياً. والمؤقتة تختفي عن الجميع بانتهاء مدتها. */
const NOTE_ROLES = ['supervisor', 'support_manager', 'technician'];
function note_groups(bool $fresh = false): array {
  static $g = null; if ($g !== null && !$fresh) return $g;
  $g = [];
  foreach (db()->query("SELECT doc_id, data FROM docs WHERE store = 'noteGroups' AND deleted = 0")->fetchAll() as $r) {
    $d = json_decode((string) $r['data'], true); if (is_array($d)) $g[(string) $r['doc_id']] = array_map('strval', (array) ($d['members'] ?? []));
  }
  return $g;
}
function note_legacy(array $u): bool { return is_sup($u) || ($u['role'] ?? '') === 'support_manager' || in_array('vault.read', (array) ($u['extraPerms'] ?? []), true); }
function note_visible(array $d, array $u): bool {
  if (!can($u, 'vault.read')) return false;
  $until = (int) ($d['until'] ?? 0); if ($until > 0 && $until <= now_ms()) return false;
  $me = (string) ($u['id'] ?? '');
  if ((string) ($d['createdBy'] ?? '') === $me) return true;
  $vis = (string) ($d['visibility'] ?? 'shared');
  if ($vis === 'private') return false;
  if ($vis === 'all') return true;
  if ($vis !== 'custom') return note_legacy($u);
  $a = is_array($d['audience'] ?? null) ? $d['audience'] : [];
  if (in_array($me, array_map('strval', (array) ($a['users'] ?? [])), true)) return true;
  if (in_array((string) ($u['role'] ?? ''), array_map('strval', (array) ($a['roles'] ?? [])), true)) return true;
  $gs = (array) ($a['groups'] ?? []);
  if ($gs) { $g = note_groups(); foreach ($gs as $gid) if (in_array($me, $g[(string) $gid] ?? [], true)) return true; }
  return false;
}
/** يضبط حقول من يرى الملاحظة: قيم معروفة وأحجام معقولة */
function note_clean(array $d): array {
  $vis = (string) ($d['visibility'] ?? 'custom');
  $d['visibility'] = in_array($vis, ['private', 'all', 'custom'], true) ? $vis : 'custom';
  $a = is_array($d['audience'] ?? null) ? $d['audience'] : [];
  $list = fn($x, int $n) => array_values(array_slice(array_unique(array_filter(array_map('strval', (array) $x), fn($v) => $v !== '')), 0, $n));
  $d['audience'] = ['users' => $list($a['users'] ?? [], 3000), 'roles' => array_values(array_intersect($list($a['roles'] ?? [], 5), NOTE_ROLES)), 'groups' => $list($a['groups'] ?? [], 100)];
  $d['until'] = max(0, (int) ($d['until'] ?? 0));
  return $d;
}
/** الملاحظات والردود الجاهزة في السحب. الملاحظة التي لا تصل المستخدم تُرسل له حذفاً: إن كانت عنده (تغيّر من يراها، أو خرج من
    مجموعتها، أو انتهت مدتها) تُمسح من جهازه، وإن لم تكن فلا ضرر. والردود الخاصة لصاحبها وحده */
function vault_rows(array $rows, array $user): array {
  $me = (string) ($user['id'] ?? ''); $out = [];
  /* تأكيد الاطلاع: يصل صاحبه وكاتب الملاحظة وحدهما */
  $need = [];
  foreach ($rows as $r) if (!(int) $r['deleted'] && $r['store'] === 'noteReads' && is_array($r['_d']) && (string) ($r['_d']['userId'] ?? '') !== $me) $need[(string) ($r['_d']['noteId'] ?? '')] = 1;
  $authors = $need ? owners_of('vault', array_keys($need), 'createdBy', []) : [];
  foreach ($rows as $r) {
    if (!(int) $r['deleted'] && $r['store'] === 'noteReads') { $d = is_array($r['_d']) ? $r['_d'] : []; if ((string) ($d['userId'] ?? '') === $me || ($authors[(string) ($d['noteId'] ?? '')] ?? '') === $me) $out[] = $r; continue; }
    if ((int) $r['deleted'] || !in_array($r['store'], ['vault', 'replies'], true)) { $out[] = $r; continue; }
    $d = is_array($r['_d']) ? $r['_d'] : [];
    if ($r['store'] === 'replies') { if (($d['scope'] ?? '') === 'all' || (string) ($d['userId'] ?? '') === $me) $out[] = $r; continue; }
    if (!note_visible($d, $user)) { $r['deleted'] = 1; $r['_d'] = null; }
    $out[] = $r;
  }
  return $out;
}
/* ── الإجازات: من يرى كل إجازة أو ملاحظة ──
   team: كل من يصل إلى التقويم بالتفاصيل. busy: يرى الزملاء «غائب» بالمدة فقط (بلا نوع ولا ملاحظات)، والإدارة ومن شوركت معه بالتفاصيل.
   mgr: صاحبها والإدارة (إدارة الإجازات) ومن شوركت معه. private: صاحبها ومن شاركه بالاسم فقط، ولا تصل غيرهم ولو كانوا مشرفين.
   ما لا يحق للحساب يُرسل له حذفاً (فيُمسح من جهازه إن تغيّر الظهور)، و«غائب» يصله بلا تفاصيل.
   خطط الإجازات (lplan) ورغباتها (wish): تصل واضع الخطة والمشاركين فيها والإدارة فقط. */
const LEAVE_TYPES = ['annual', 'sick', 'emergency', 'training', 'mission', 'comp', 'other'];
/* الجولة 39: عدّ أيام الإجازة كما في الواجهة (أيام العمل دون عطلة الأسبوع والعطل الرسمية، أو التقويمية) */
function leave_cfg(): array { if (!isset($GLOBALS['LV_CFG'])) { $d = doc_data('meta', 'leavecfg'); $GLOBALS['LV_CFG'] = is_array($d['value'] ?? null) ? $d['value'] : []; } return $GLOBALS['LV_CFG']; }
function leave_count(string $a, string $b): int {
  if (!leave_day($a) || !leave_day($b) || $b < $a) return 0;
  $c = leave_cfg(); $cal = ($c['countBy'] ?? 'work') === 'cal';
  $we = array_map('intval', (array) ($c['weekend'] ?? [5, 6])); $hol = (array) ($c['holidays'] ?? []);
  $n = 0;
  for ($t = strtotime($a . ' 12:00:00'), $e = strtotime($b . ' 12:00:00'), $i = 0; $t <= $e && $i < 800; $t += 86400, $i++) {
    if ($cal) { $n++; continue; }
    if (in_array((int) date('w', $t), $we, true)) continue;
    $s = date('Y-m-d', $t);
    foreach ($hol as $h) { if (!is_array($h)) continue; $hf = (string) ($h['from'] ?? ''); $ht = (string) (($h['to'] ?? '') ?: $hf); if ($hf !== '' && $hf <= $s && $s <= $ht) continue 2; }
    $n++;
  }
  return $n;
}
/** رغبات الخطة كلها (من القاعدة مع ما في دفعة المزامنة الحالية) */
function leave_plan_docs(string $pid): array {
  $all = [];
  if (isset($GLOBALS['LV_SIBS']) && is_callable($GLOBALS['LV_SIBS'])) $all = ($GLOBALS['LV_SIBS'])($pid);
  else { $st = db()->prepare("SELECT doc_id, data FROM docs WHERE store = 'leaves' AND deleted = 0 AND JSON_UNQUOTE(JSON_EXTRACT(data, '$.planId')) = ?"); $st->execute([$pid]); foreach ($st->fetchAll() as $r) { $d = json_decode((string) $r['data'], true); if (is_array($d)) $all[(string) $r['doc_id']] = $d; } }
  foreach ((array) ($GLOBALS['PUSH_BATCH'] ?? []) as $k => $d) if (strpos((string) $k, 'leaves|') === 0 && is_array($d) && (string) ($d['planId'] ?? '') === $pid) $all[substr((string) $k, 7)] = $d;
  return $all;
}
/** الإجازات المسجلة غير المرفوضة الظاهرة للفريق في فترة: أصحابها يُحسبون في عدد الغائبين */
function leave_live_in(string $from, string $to): array {
  $rows = [];
  if (isset($GLOBALS['LV_LEAVES']) && is_callable($GLOBALS['LV_LEAVES'])) $rows = ($GLOBALS['LV_LEAVES'])($from, $to);
  else { $st = db()->prepare("SELECT doc_id, data FROM docs WHERE store = 'leaves' AND deleted = 0 AND JSON_UNQUOTE(JSON_EXTRACT(data, '$.from')) <= ? AND JSON_UNQUOTE(JSON_EXTRACT(data, '$.to')) >= ?"); $st->execute([$to, $from]); foreach ($st->fetchAll() as $r) { $d = json_decode((string) $r['data'], true); if (is_array($d)) $rows[(string) $r['doc_id']] = $d; } }
  foreach ((array) ($GLOBALS['PUSH_BATCH'] ?? []) as $k => $d) if (strpos((string) $k, 'leaves|') === 0 && is_array($d)) $rows[substr((string) $k, 7)] = $d;
  return array_values(array_filter($rows, fn($d) => is_array($d) && (string) ($d['kind'] ?? 'leave') === 'leave' && (string) ($d['status'] ?? '') !== 'rejected' && in_array((string) ($d['vis'] ?? 'team'), ['team', 'busy'], true) && (string) ($d['from'] ?? '') <= $to && (string) ($d['to'] ?? '') >= $from));
}
/** يوم عمل: ليس عطلة أسبوعية ولا عطلة رسمية (كما في الواجهة) */
function leave_is_work(string $s): bool {
  $c = leave_cfg(); $t = strtotime($s . ' 12:00:00');
  if (in_array((int) date('w', $t), array_map('intval', (array) ($c['weekend'] ?? [5, 6])), true)) return false;
  foreach ((array) ($c['holidays'] ?? []) as $h) { if (!is_array($h)) continue; $hf = (string) ($h['from'] ?? ''); $ht = (string) (($h['to'] ?? '') ?: $hf); if ($hf !== '' && $hf <= $s && $s <= $ht) return false; }
  return true;
}
/** رغبات الفني الأخرى في الخطة بالأولوية نفسها */
function leave_wish_sibs(string $pid, string $uid, int $pri, string $except): array {
  $all = leave_plan_docs($pid);
  $out = [];
  foreach ($all as $id => $d) if ((string) $id !== $except && ($d['kind'] ?? '') === 'wish' && (string) ($d['planId'] ?? '') === $pid && (string) ($d['userId'] ?? '') === $uid && ((int) ($d['pri'] ?? 1) === 2 ? 2 : 1) === $pri) $out[] = $d;
  return $out;
}
function leave_plan(string $id): ?array { if ($id === '') return null; $d = doc_data('leaves', $id); return is_array($d) && ($d['kind'] ?? '') === 'lplan' ? $d : null; }
/** من يرى الخطة: واضعها ومشاركوها ومن شُورِكت معه ومعتمِدها المختار، والإدارة إلا إن جُعلت «للمعنيين فقط» */
function leave_plan_sees(array $p, array $u): bool {
  $me = (string) ($u['id'] ?? ''); if ($me === '') return false;
  if (leave_in_plan($p, $me)) return true;
  if (in_array($me, array_map('strval', (array) ($p['share'] ?? [])), true)) return true;
  if ((string) ($p['approver'] ?? '') === $me) return true;
  return can($u, 'leaves.manage') && (string) ($p['vis'] ?? 'team') !== 'members';
}
function leave_in_plan(?array $p, string $uid): bool { return $p !== null && $uid !== '' && ((string) ($p['createdBy'] ?? '') === $uid || in_array($uid, array_map('strval', (array) ($p['members'] ?? [])), true)); }
/** $plan: خطة الرغبة إن كانت معروفة (false = يُبحث عنها) */
function leave_access(array $d, array $u, $plan = false): string {
  if (!can_any($u, ['leaves', 'leaves.manage'])) return '';
  $kind = (string) ($d['kind'] ?? 'leave');
  if ($kind === 'style') return 'full';
  $me = (string) ($u['id'] ?? '');
  if ($kind === 'lplan') return leave_plan_sees($d, $u) ? 'full' : '';
  /* قائمة أسماء الإجازات المشتركة: للجميع */
  if ($kind === 'ttl') return 'full';
  /* الرصيد الممنوح: للإدارة ولأصحابه */
  if ($kind === 'bal') return (can($u, 'leaves.manage') || in_array($me, array_map('strval', (array) ($d['userIds'] ?? [])), true)) ? 'full' : '';
  if ($kind === 'wish') {
    if ((string) ($d['userId'] ?? '') === $me) return 'full';
    if ($plan === false) $plan = leave_plan((string) ($d['planId'] ?? ''));
    if (!is_array($plan)) return can($u, 'leaves.manage') ? 'full' : '';
    return leave_plan_sees($plan, $u) ? 'full' : '';
  }
  $owner = (string) ($kind === 'note' ? ($d['createdBy'] ?? '') : ($d['userId'] ?? ''));
  if ($owner === $me) return 'full';
  /* من وضع الإجازة لغيره (المشرف) يراها ولو جعلها «للفني المعني فقط» */
  if ($kind === 'leave' && (string) ($d['createdBy'] ?? '') === $me) return 'full';
  if (in_array($me, array_map('strval', (array) ($d['share'] ?? [])), true)) return 'full';
  $vis = (string) ($d['vis'] ?? 'team');
  if ($vis === 'private') return '';
  if (can($u, 'leaves.manage')) return 'full';
  if ($vis === 'mgr') return '';
  if ($vis === 'busy') return $kind === 'note' ? '' : 'busy';
  return 'full';
}
function leave_mask(array $d): array {
  return ['id' => (string) ($d['id'] ?? ''), 'kind' => 'leave', 'userId' => (string) ($d['userId'] ?? ''), 'from' => (string) ($d['from'] ?? ''), 'to' => (string) ($d['to'] ?? ''),
    'type' => 'busy', 'status' => (string) ($d['status'] ?? 'plan'), 'vis' => 'busy', 'masked' => 1, 'updatedAt' => (int) ($d['updatedAt'] ?? 0)];
}
function leave_rows(array $rows, array $user): array {
  /* خطط الرغبات في الدفعة: من الدفعة نفسها، والباقي باستعلام واحد */
  $plans = []; $need = [];
  foreach ($rows as $r) {
    if ($r['store'] !== 'leaves' || (int) $r['deleted'] || !is_array($r['_d'])) continue;
    $k = (string) ($r['_d']['kind'] ?? '');
    if ($k === 'lplan') $plans[(string) $r['doc_id']] = $r['_d']; elseif ($k === 'wish') $need[(string) ($r['_d']['planId'] ?? '')] = 1;
  }
  $need = array_values(array_diff(array_keys($need), array_keys($plans), ['']));
  foreach (array_chunk($need, 500) as $chunk) {
    $st = db()->prepare("SELECT doc_id, data FROM docs WHERE store = 'leaves' AND deleted = 0 AND doc_id IN (" . implode(',', array_fill(0, count($chunk), '?')) . ")");
    $st->execute($chunk);
    foreach ($st->fetchAll() as $x) { $d = json_decode((string) $x['data'], true); if (is_array($d)) $plans[(string) $x['doc_id']] = $d; }
  }
  foreach ($rows as $i => $r) {
    if ($r['store'] !== 'leaves' || (int) $r['deleted'] || !is_array($r['_d'])) continue;
    $a = leave_access($r['_d'], $user, ($r['_d']['kind'] ?? '') === 'wish' ? ($plans[(string) ($r['_d']['planId'] ?? '')] ?? null) : false);
    if ($a === '') { $rows[$i]['deleted'] = 1; $rows[$i]['_d'] = null; }
    elseif ($a === 'busy') $rows[$i]['_d'] = leave_mask($r['_d']);
  }
  return $rows;
}
function leave_day(string $s): bool { return (bool) preg_match('/^\d{4}-\d{2}-\d{2}$/', $s) && checkdate((int) substr($s, 5, 2), (int) substr($s, 8, 2), (int) substr($s, 0, 4)); }
function leave_span_ok(string $a, string $b): bool { return $b >= $a && (strtotime($b . ' 12:00:00') - strtotime($a . ' 12:00:00')) / 86400 <= 366; }
function leave_ids($x, int $n): array { return array_values(array_slice(array_unique(array_filter(array_map('strval', (array) $x), fn($v) => $v !== '' && strlen($v) <= 120)), 0, $n)); }
function leave_hex($v): string { return is_string($v) && preg_match('/^#[0-9a-fA-F]{6}$/', $v) ? $v : ''; }
function leave_icon($v): string { return is_string($v) && preg_match('/^[a-z0-9-]{1,30}$/', $v) ? $v : ''; }
/** ألوان الأيام الخاصة (الجولة 45): لون لكل يوم من الأسبوع، والعطلة الأسبوعية، والعطل الرسمية، والشدة، والنمط */
function leave_look($x): ?array {
  if (!is_array($x)) return null;
  $w = is_array($x['wd'] ?? null) ? array_values($x['wd']) : []; $wd = [];
  for ($i = 0; $i < 7; $i++) $wd[] = leave_hex($w[$i] ?? '');
  return ['wd' => $wd, 'we' => leave_hex($x['we'] ?? ''), 'hol' => leave_hex($x['hol'] ?? ''), 'a' => max(4, min(45, (int) ($x['a'] ?? 14))), 'pat' => ($x['pat'] ?? '') === 'solid' ? 'solid' : 'stripe'];
}
/** حقول معروفة بأحجام معقولة؛ null إن كانت البيانات غير صالحة */
/** سجل خطة الإجازات: يُحفظ القديم كما هو، وتُضاف الإدخالات الجديدة فقط (بمعرّفها) باسم من عدّل ووقت الخادم */
function leave_hist(?array $old, array $data, string $me): array {
  $oh = array_values(array_filter((array) (($old ?? [])['hist'] ?? []), 'is_array'));
  $ids = []; foreach ($oh as $h) $ids[(string) ($h['id'] ?? '')] = 1;
  $add = [];
  foreach ((array) ($data['hist'] ?? []) as $h) {
    if (!is_array($h)) continue;
    $id = cut((string) ($h['id'] ?? ''), 40); $t = cut(trim((string) ($h['t'] ?? '')), 300);
    if ($id === '' || $t === '' || isset($ids[$id])) continue;
    $ids[$id] = 1; $add[] = ['id' => $id, 'at' => now_ms(), 'by' => $me, 't' => $t];
    if (count($add) >= 20) break;
  }
  return array_slice(array_merge($oh, $add), -80);
}
function leave_clean(array $d, string $kind): ?array {
  $id = (string) ($d['id'] ?? ''); if ($id === '' || strlen($id) > 120) return null;
  $vis = (string) ($d['vis'] ?? 'team');
  $base = ['id' => $id, 'kind' => $kind, 'share' => leave_ids($d['share'] ?? [], 60), 'updatedAt' => (int) ($d['updatedAt'] ?? now_ms())];
  if ($kind === 'note') {
    $date = (string) ($d['date'] ?? ''); $to = (string) ($d['to'] ?? '');
    if (!leave_day($date)) return null;
    if ($to !== '' && (!leave_day($to) || !leave_span_ok($date, $to))) return null;
    $text = cut(trim((string) ($d['text'] ?? '')), 1000); if ($text === '') return null;
    $tone = (string) ($d['tone'] ?? 'sky');
    return $base + ['date' => $date, 'to' => $to === $date ? '' : $to, 'text' => $text, 'tone' => in_array($tone, ['sky', 'amber', 'red', 'teal', 'violet'], true) ? $tone : 'sky', 'color' => leave_hex($d['color'] ?? ''), 'icon' => leave_icon($d['icon'] ?? ''), 'vis' => in_array($vis, ['team', 'mgr', 'private'], true) ? $vis : 'team', 'userId' => (string) ($d['userId'] ?? '')];
  }
  $from = (string) ($d['from'] ?? ''); $to = (string) ($d['to'] ?? '');
  if ($kind === 'lplan') {
    if (!leave_day($from) || !leave_day($to) || $to < $from || (strtotime($to . ' 12:00:00') - strtotime($from . ' 12:00:00')) / 86400 > 800) return null;
    $title = cut(trim((string) ($d['title'] ?? '')), 120); if ($title === '') return null;
    $dl = (string) ($d['deadline'] ?? ''); $ps = (string) ($d['state'] ?? 'collect');
    return ['id' => $id, 'kind' => 'lplan', 'title' => $title, 'color' => leave_hex($d['color'] ?? ''), 'icon' => leave_icon($d['icon'] ?? ''), 'balId' => cut((string) ($d['balId'] ?? ''), 120), 'open' => empty($d['open']) ? 0 : 1, 'from' => $from, 'to' => $to, 'deadline' => leave_day($dl) ? $dl : '', 'members' => leave_ids($d['members'] ?? [], 300),
      'maxOff' => max(0, min(50, (int) ($d['maxOff'] ?? 0))), 'allowAlt' => empty($d['allowAlt']) ? 0 : 1, 'state' => in_array($ps, ['collect', 'arrange', 'final', 'closed'], true) ? $ps : 'collect',
      'maxHard' => empty($d['maxHard']) ? 0 : 1, 'quota' => max(0, min(365, (int) ($d['quota'] ?? 0))),
      'vis' => (string) ($d['vis'] ?? 'team') === 'members' ? 'members' : 'team', 'share' => leave_ids($d['share'] ?? [], 100), 'approver' => cut((string) ($d['approver'] ?? ''), 120),
      'apprState' => in_array((string) ($d['apprState'] ?? ''), ['pending', 'approved', 'rejected'], true) ? (string) $d['apprState'] : '', 'apprBy' => cut((string) ($d['apprBy'] ?? ''), 120), 'apprAt' => (int) ($d['apprAt'] ?? 0),
      'apprNote' => cut(trim((string) ($d['apprNote'] ?? '')), 500), 'apprReqBy' => cut((string) ($d['apprReqBy'] ?? ''), 120), 'apprReqAt' => (int) ($d['apprReqAt'] ?? 0), 'apprReqNote' => cut(trim((string) ($d['apprReqNote'] ?? '')), 500), 'qexact' => empty($d['qexact']) || empty($d['quota']) ? 0 : 1, 'split' => max(0, min(20, (int) ($d['split'] ?? 0))),
      'note' => cut(trim((string) ($d['note'] ?? '')), 2000), 'updatedAt' => (int) ($d['updatedAt'] ?? now_ms())];
  }
  if ($kind === 'bal') {
    if (!leave_day($from) || !leave_day($to) || $to < $from || (strtotime($to . ' 12:00:00') - strtotime($from . ' 12:00:00')) / 86400 > 800) return null;
    $title = cut(trim((string) ($d['title'] ?? '')), 80); if ($title === '') return null;
    $bt = (string) ($d['type'] ?? 'any'); if ($bt !== 'any' && !in_array($bt, LEAVE_TYPES, true)) $bt = 'any';
    $ids = leave_ids($d['userIds'] ?? [], 300); $per = [];
    foreach ((array) ($d['per'] ?? []) as $k => $v) { $k = (string) $k; if (in_array($k, $ids, true)) $per[$k] = max(0, min(365, round((float) $v, 1))); }
    return ['id' => $id, 'kind' => 'bal', 'title' => $title, 'days' => max(0, min(365, round((float) ($d['days'] ?? 0), 1))), 'type' => $bt, 'from' => $from, 'to' => $to,
      'userIds' => $ids, 'per' => (object) $per, 'note' => cut(trim((string) ($d['note'] ?? '')), 500), 'updatedAt' => (int) ($d['updatedAt'] ?? now_ms())];
  }
  if (!leave_day($from) || !leave_day($to) || !leave_span_ok($from, $to)) return null;
  $type = (string) ($d['type'] ?? 'annual'); if (!in_array($type, LEAVE_TYPES, true)) $type = 'other';
  if ($kind === 'wish') {
    $pid = (string) ($d['planId'] ?? ''); if ($pid === '' || strlen($pid) > 120) return null;
    $o = $d['orig'] ?? null; $o = is_array($o) && leave_day((string) ($o['from'] ?? '')) && leave_day((string) ($o['to'] ?? '')) ? ['from' => (string) $o['from'], 'to' => (string) $o['to']] : null;
    return ['id' => $id, 'kind' => 'wish', 'planId' => $pid, 'userId' => (string) ($d['userId'] ?? ''), 'title' => cut(trim((string) ($d['title'] ?? '')), 60), 'color' => leave_hex($d['color'] ?? ''), 'icon' => leave_icon($d['icon'] ?? ''), 'balId' => cut((string) ($d['balId'] ?? ''), 120), 'from' => $from, 'to' => $to, 'type' => $type, 'pri' => (int) ($d['pri'] ?? 1) === 2 ? 2 : 1,
      'state' => ($d['state'] ?? '') === 'agreed' ? 'agreed' : 'wish', 'note' => cut(trim((string) ($d['note'] ?? '')), 1000), 'changeNote' => cut(trim((string) ($d['changeNote'] ?? '')), 500),
      'orig' => $o, 'changedBy' => (string) ($d['changedBy'] ?? ''), 'changedAt' => (int) ($d['changedAt'] ?? 0), 'leaveId' => cut((string) ($d['leaveId'] ?? ''), 120), 'updatedAt' => (int) ($d['updatedAt'] ?? now_ms())];
  }
  $st = (string) ($d['status'] ?? 'plan'); if (!in_array($st, ['plan', 'pending', 'approved', 'rejected'], true)) $st = 'plan';
  $dn = [];
  foreach ((array) ($d['dayNotes'] ?? []) as $k => $v) { $k = (string) $k; $v = cut(trim((string) $v), 500); if ($v !== '' && leave_day($k) && $k >= $from && $k <= $to && count($dn) < 400) $dn[$k] = $v; }
  return $base + ['userId' => (string) ($d['userId'] ?? ''), 'planId' => cut((string) ($d['planId'] ?? ''), 120), 'title' => cut(trim((string) ($d['title'] ?? '')), 60), 'icon' => preg_match('/^[a-z0-9-]{1,30}$/', (string) ($d['icon'] ?? '')) ? (string) $d['icon'] : '', 'color' => preg_match('/^#[0-9a-fA-F]{6}$/', (string) ($d['color'] ?? '')) ? (string) $d['color'] : '', 'balId' => cut((string) ($d['balId'] ?? ''), 120), 'grp' => cut((string) ($d['grp'] ?? ''), 40), 'from' => $from, 'to' => $to, 'type' => $type, 'status' => $st, 'vis' => in_array($vis, ['team', 'busy', 'mgr', 'private'], true) ? $vis : 'team',
    'note' => cut(trim((string) ($d['note'] ?? '')), 2000), 'dayNotes' => (object) $dn, 'decidedBy' => (string) ($d['decidedBy'] ?? ''), 'decidedAt' => (int) ($d['decidedAt'] ?? 0), 'decisionNote' => cut(trim((string) ($d['decisionNote'] ?? '')), 500)];
}
/** كتابة الإجازات: صاحب الإجازة يضيفها ويعدّلها ويحذفها، ومن يملك «إدارة الإجازات» يعتمد ويرفض ويعدّل ما يراه.
    الاعتماد والرفض للإدارة وحدها، وتغيير مدة إجازة معتمدة أو نوعها أو صاحبها يعيدها «بانتظار الاعتماد» */
function leave_write(array $user, ?array $old, $new, bool $deleted) {
  if (!can_any($user, ['leaves', 'leaves.manage'])) return null;
  $me = (string) ($user['id'] ?? ''); $mgr = can($user, 'leaves.manage');
  $data = is_array($new) ? $new : [];
  $src = $old ?: $data; $kind = (string) ($src['kind'] ?? 'leave');
  if (!in_array($kind, ['leave', 'note', 'style', 'lplan', 'wish', 'bal', 'ttl'], true)) return null;
  /* أسماء الإجازات المشتركة: يضيفها الجميع، ويحذفها مُضيفها أو الإدارة */
  if ($kind === 'ttl') {
    if ($deleted) return $old && ((string) ($old['createdBy'] ?? '') === $me || $mgr) ? $new : null;
    $id = (string) ($data['id'] ?? ''); $nm = cut(trim((string) ($data['name'] ?? '')), 80);
    if ($nm === '' || strpos($id, 'ttl:') !== 0 || strlen($id) > 120) return null;
    if ($old) return ((string) ($old['createdBy'] ?? '') === $me || $mgr) ? array_merge($old, ['name' => $nm, 'updatedAt' => now_ms()]) : $old;
    return ['id' => $id, 'kind' => 'ttl', 'name' => $nm, 'createdBy' => $me, 'createdAt' => now_ms(), 'updatedAt' => now_ms()];
  }
  /* الأرصدة يمنحها ويعدّلها ويحذفها من يملك «إدارة الإجازات» وحده */
  if ($kind === 'bal') {
    if (!$mgr) return null;
    if ($deleted) return $old ? $new : null;
    $c = leave_clean($data, 'bal'); if ($c === null) return null;
    if ($old && $c['id'] !== (string) ($old['id'] ?? '')) return null;
    $c['createdBy'] = $old ? (string) ($old['createdBy'] ?? $me) : $me;
    $c['createdAt'] = $old ? (int) ($old['createdAt'] ?? now_ms()) : now_ms();
    return $c;
  }
  if ($old && !$deleted && (string) ($data['kind'] ?? 'leave') !== $kind) return null;
  if ($kind === 'style') {
    $uid = (string) ($src['userId'] ?? '');
    if ((string) ($src['id'] ?? '') !== 'lvs:' . $uid || ($uid !== $me && !$mgr)) return null;
    if ($deleted) return $new;
    if ((string) ($data['userId'] ?? '') !== $uid || (string) ($data['id'] ?? '') !== 'lvs:' . $uid) return null;
    $color = (string) ($data['color'] ?? ''); $icon = (string) ($data['icon'] ?? '');
    $sty = ['id' => 'lvs:' . $uid, 'kind' => 'style', 'userId' => $uid, 'color' => preg_match('/^#[0-9a-fA-F]{6}$/', $color) ? $color : '', 'icon' => preg_match('/^[a-z0-9-]{1,30}$/', $icon) ? $icon : '', 'updatedAt' => (int) ($data['updatedAt'] ?? now_ms())];
    $lk = leave_look($data['look'] ?? null); if ($lk !== null) $sty['look'] = $lk;
    return $sty;
  }
  /* الخطة: ينشئها من يصل إلى التقويم، ويعدّلها ويحذفها واضعها والإدارة */
  if ($kind === 'lplan') {
    $coordP = !$old || (string) ($old['createdBy'] ?? '') === $me || ($mgr && leave_plan_sees($old, $user));
    if ($old && !$coordP) {
      /* المعتمِد المختار (فني أو إداري أو مشرف): يقرر فقط — اعتماد أو رد مع ملاحظة — ما دام الطلب قائماً */
      if ($deleted || (string) ($old['approver'] ?? '') !== $me || (string) ($old['apprState'] ?? '') !== 'pending') return null;
      $st = (string) ($data['apprState'] ?? ''); if (!in_array($st, ['approved', 'rejected'], true)) return null;
      return array_merge($old, ['apprState' => $st, 'apprBy' => $me, 'apprAt' => now_ms(), 'apprNote' => cut(trim((string) ($data['apprNote'] ?? '')), 500), 'updatedAt' => (int) ($data['updatedAt'] ?? now_ms())]);
    }
    if ($old) { if ($deleted) return $new; }
    elseif ($deleted) return null;
    $c = leave_clean($data, 'lplan'); if ($c === null) return null;
    if ($old && $c['id'] !== (string) ($old['id'] ?? '')) return null;
    $c['createdBy'] = $old ? (string) ($old['createdBy'] ?? $me) : $me;
    $c['createdAt'] = $old ? (int) ($old['createdAt'] ?? now_ms()) : now_ms();
    $c['hist'] = leave_hist($old, $data, $me);
    /* حالة الاعتماد: يطلبها واضع الخطة أو يلغيها، ولا يقررها إلا المعتمِد المختار */
    $o = $old ?: [];
    $same = (string) ($o['approver'] ?? '') === $c['approver'] && (string) ($o['apprState'] ?? '') === $c['apprState'];
    $decide = in_array($c['apprState'], ['approved', 'rejected'], true);
    if ($decide && $c['approver'] === $me && (string) ($o['approver'] ?? '') === $me && (string) ($o['apprState'] ?? '') === 'pending') { $c['apprBy'] = $me; $c['apprAt'] = now_ms(); }
    elseif ($decide || $same) {
      if (!$same) { $c['apprState'] = (string) ($o['apprState'] ?? ''); $c['approver'] = (string) ($o['approver'] ?? ''); }
      foreach (['apprBy', 'apprNote', 'apprReqBy', 'apprReqNote'] as $k) $c[$k] = (string) ($o[$k] ?? '');
      foreach (['apprAt', 'apprReqAt'] as $k) $c[$k] = (int) ($o[$k] ?? 0);
    } else { $c['apprBy'] = ''; $c['apprAt'] = 0; $c['apprNote'] = ''; $c['apprReqBy'] = $c['apprState'] === 'pending' ? $me : ''; $c['apprReqAt'] = $c['apprState'] === 'pending' ? now_ms() : 0; if ($c['apprState'] === '') { $c['approver'] = ''; $c['apprReqNote'] = ''; } }
    return $c;
  }
  /* الرغبة: يسجلها المشارك لنفسه ما دامت الخطة مفتوحة، ويضيفها واضع الخطة لأي مشارك ويعدّلها في أي وقت.
     تحريك رغبة غيرك يحفظ أصلها ومن عدّلها، والاتفاق عليها لواضع الخطة وحده */
  if ($kind === 'wish') {
    $p = leave_plan((string) ($src['planId'] ?? ''));
    if ($p === null) return ($deleted && $old && ((string) ($old['userId'] ?? '') === $me || $mgr)) ? $new : null;
    $coord = (string) ($p['createdBy'] ?? '') === $me || ($mgr && leave_plan_sees($p, $user));
    $open = in_array((string) ($p['state'] ?? 'collect'), ['collect', 'arrange'], true);
    if ($old) {
      $own = (string) ($old['userId'] ?? '') === $me;
      if (!$coord && (!$own || !$open)) return null;
      if ($deleted) return $new;
    } elseif ($deleted) return null;
    $c = leave_clean($data, 'wish'); if ($c === null) return null;
    if ($old && ($c['id'] !== (string) ($old['id'] ?? '') || $c['planId'] !== (string) ($old['planId'] ?? '') || $c['userId'] !== (string) ($old['userId'] ?? ''))) return null;
    if (!$old && !$coord && ($c['userId'] !== $me || !$open)) return null;
    if (!in_array($c['userId'], array_map('strval', (array) ($p['members'] ?? [])), true)) return null;
    if ($c['from'] < (string) ($p['from'] ?? '') || $c['to'] > (string) ($p['to'] ?? '')) return null;
    /* أيام كل مشارك: لا يتجاوز مجموع فتراته (بالأولوية نفسها) العدد المحدد، ولا عدد الفترات «متصلة فقط» أو الحد الأقصى؛
       وتعديل رغبة قائمة لا يُرفض ما دام لا يزيد التجاوز (إن خُفّض العدد بعد التسجيل) */
    $q = (int) ($p['quota'] ?? 0); $sp = (int) ($p['split'] ?? 0);
    /* الجولة 47: خطة مبنية على إجازة ممنوحة: أيام المشارك هي أيامه في تلك الإجازة (ولا تزيد على عدد الخطة إن حُدد) */
    $gid = (string) ($p['balId'] ?? ''); $linked = false;
    if ($gid !== '') { $g = doc_data('leaves', $gid); if (is_array($g) && ($g['kind'] ?? '') === 'bal' && in_array($c['userId'], array_map('strval', (array) ($g['userIds'] ?? [])), true)) { $per = (array) ($g['per'] ?? []); $gd = (int) floor((float) ($per[$c['userId']] ?? ($g['days'] ?? 0))); $q = $q > 0 ? min($q, $gd) : $gd; $linked = true; } }
    if ($q > 0 || $sp > 0 || $linked) {
      $same = $old && ((int) ($old['pri'] ?? 1) === 2 ? 2 : 1) === $c['pri'];
      $sib = leave_wish_sibs($c['planId'], $c['userId'], $c['pri'], $c['id']);
      if ($sp > 0 && !$same && count($sib) + 1 > $sp) return null;
      if ($q > 0 || $linked) {
        $used = 0; foreach ($sib as $w) $used += leave_count((string) ($w['from'] ?? ''), (string) ($w['to'] ?? ''));
        $tot = $used + leave_count($c['from'], $c['to']); $prev = $same ? $used + leave_count((string) ($old['from'] ?? ''), (string) ($old['to'] ?? '')) : $used;
        if ($tot > $q && $tot > $prev) return null;
      }
    }
    /* العدد المسموح بالإجازة في اليوم نفسه (إن كان ملزماً): لا تُضاف رغبة أولى إلى يوم عمل امتلأ برغبات الآخرين وإجازاتهم المسجلة.
       الأيام التي كانت تغطيها النسخة السابقة من الرغبة لا تُراجع، فلا يُمنع تعديل لا يزيد شيئاً */
    $mx = (int) ($p['maxOff'] ?? 0);
    if ($mx > 0 && !empty($p['maxHard']) && $c['pri'] === 1) {
      $prev = ($old && ((int) ($old['pri'] ?? 1) === 2 ? 2 : 1) === 1) ? [(string) ($old['from'] ?? ''), (string) ($old['to'] ?? '')] : null;
      $a = max($c['from'], (string) ($p['from'] ?? '')); $b = min($c['to'], (string) ($p['to'] ?? ''));
      $occ = [];
      foreach (leave_plan_docs($c['planId']) as $id => $w) if ((string) $id !== $c['id'] && ($w['kind'] ?? '') === 'wish' && (string) ($w['planId'] ?? '') === $c['planId'] && (int) ($w['pri'] ?? 1) !== 2 && (string) ($w['userId'] ?? '') !== $c['userId']) $occ[] = [(string) ($w['from'] ?? ''), (string) ($w['to'] ?? ''), (string) ($w['userId'] ?? '')];
      foreach (leave_live_in($a, $b) as $l) if ((string) ($l['userId'] ?? '') !== $c['userId']) $occ[] = [(string) ($l['from'] ?? ''), (string) ($l['to'] ?? ''), (string) ($l['userId'] ?? '')];
      for ($t = strtotime($a . ' 12:00:00'), $e = strtotime($b . ' 12:00:00'), $i = 0; $t <= $e && $i < 400; $t += 86400, $i++) {
        $s = date('Y-m-d', $t);
        if ($prev && $s >= $prev[0] && $s <= $prev[1]) continue;
        if (!leave_is_work($s)) continue;
        $who = []; foreach ($occ as [$f0, $t0, $u0]) if ($f0 <= $s && $s <= $t0) $who[$u0] = 1;
        if (count($who) >= $mx) return null;
      }
    }
    $c['createdBy'] = $old ? (string) ($old['createdBy'] ?? '') : $me;
    $c['createdAt'] = $old ? (int) ($old['createdAt'] ?? now_ms()) : now_ms();
    $isOwner = $c['userId'] === $me;
    if (!$coord) { $c['state'] = $old ? (string) ($old['state'] ?? 'wish') : 'wish'; $c['leaveId'] = $old ? (string) ($old['leaveId'] ?? '') : ''; }
    if ($old) {
      $moved = $c['from'] !== (string) ($old['from'] ?? '') || $c['to'] !== (string) ($old['to'] ?? '');
      if ($moved && !$isOwner) { $c['orig'] = is_array($old['orig'] ?? null) ? $old['orig'] : ['from' => (string) ($old['from'] ?? ''), 'to' => (string) ($old['to'] ?? '')]; $c['changedBy'] = $me; $c['changedAt'] = now_ms(); }
      elseif ($moved) { $c['orig'] = null; $c['changedBy'] = ''; $c['changedAt'] = 0; $c['changeNote'] = ''; if (!$coord) $c['state'] = 'wish'; }
      else { $c['orig'] = $old['orig'] ?? null; $c['changedBy'] = (string) ($old['changedBy'] ?? ''); $c['changedAt'] = (int) ($old['changedAt'] ?? 0); if ($isOwner && !$coord) $c['changeNote'] = (string) ($old['changeNote'] ?? ''); }
    } else { $c['orig'] = null; $c['changedBy'] = ''; $c['changedAt'] = 0; }
    return $c;
  }
  $owner = fn(array $d) => (string) ($kind === 'note' ? ($d['createdBy'] ?? '') : ($d['userId'] ?? ''));
  if ($old) {
    if ($owner($old) !== $me && !($mgr && leave_access($old, $user) === 'full')) return null;
    if ($deleted) return $new;
  } elseif ($deleted) return null;
  $c = leave_clean($data, $kind); if ($c === null) return null;
  if ($old && $c['id'] !== (string) ($old['id'] ?? '')) return null;
  if ($kind === 'note') {
    $c['createdBy'] = $old ? (string) ($old['createdBy'] ?? $me) : $me;
    $c['userId'] = $c['createdBy'];
    $c['createdAt'] = $old ? (int) ($old['createdAt'] ?? now_ms()) : now_ms();
    return $c;
  }
  /* إجازة لغيرك: للإدارة، ولواضع خطة يثبّت رغبات المشاركين فيها */
  if (!$old && $c['userId'] !== $me && !$mgr) {
    $p = leave_plan($c['planId']);
    if ($p === null || (string) ($p['createdBy'] ?? '') !== $me || !in_array($c['userId'], array_map('strval', (array) ($p['members'] ?? [])), true)) return null;
  }
  if ($old && $c['userId'] !== (string) ($old['userId'] ?? '') && !$mgr) return null;
  if ($c['userId'] === '') return null;
  $c['createdBy'] = $old ? (string) ($old['createdBy'] ?? '') : $me;
  $c['createdAt'] = $old ? (int) ($old['createdAt'] ?? now_ms()) : now_ms();
  $prev = $old ? (string) ($old['status'] ?? 'plan') : '';
  $core = fn(array $d) => implode('|', [(string) ($d['userId'] ?? ''), (string) ($d['type'] ?? ''), (string) ($d['from'] ?? ''), (string) ($d['to'] ?? '')]);
  $same = $old && $core($old) === $core($c);
  if (!$mgr) {
    /* القرار ليس لصاحب الإجازة: يبقى كما كان ما دامت المدة والنوع كما هما، وإلا تعود الإجازة طلباً */
    if (in_array($c['status'], ['approved', 'rejected'], true) && !($same && $prev === $c['status'])) $c['status'] = 'pending';
    if ($prev === 'approved' && !$same && $c['status'] === 'approved') $c['status'] = 'pending';
    foreach (['decidedBy', 'decidedAt', 'decisionNote'] as $k) $c[$k] = $old ? ($old[$k] ?? ($k === 'decidedAt' ? 0 : '')) : ($k === 'decidedAt' ? 0 : '');
  } elseif (in_array($c['status'], ['approved', 'rejected'], true) && $prev !== $c['status']) {
    $c['decidedBy'] = $me; $c['decidedAt'] = now_ms();
  } elseif ($old) {
    foreach (['decidedBy', 'decidedAt'] as $k) $c[$k] = $old[$k] ?? ($k === 'decidedAt' ? 0 : '');
  }
  return $c;
}
/** صيانة الملاحظات مع النبضات (مرة في الدقيقة على الأكثر): تُحذف المؤقتة المنتهية من الخادم ومن كل الأجهزة،
    وتُحوَّل «المشتركة» القديمة إلى قائمة صريحة بمن كان يراها، فتظهر في محرر الملاحظة ويمكن تعديلها */
function notes_maintain(): void {
  $mark = bk_base() . DIRECTORY_SEPARATOR . 'notes-check';
  if (is_file($mark) && time() - (int) @filemtime($mark) < 60) return;
  @touch($mark);
  $pdo = db(); $t = now_ms(); $legacy = null;
  foreach ($pdo->query("SELECT doc_id, data FROM docs WHERE store = 'vault' AND deleted = 0")->fetchAll() as $r) {
    $d = json_decode((string) $r['data'], true); if (!is_array($d)) continue;
    $until = (int) ($d['until'] ?? 0);
    if ($until > 0 && $until <= $t) { $rev = bump_rev(); $pdo->prepare("UPDATE docs SET deleted = 1, data = '{}', rev = ?, updated_at = ? WHERE store = 'vault' AND doc_id = ? AND deleted = 0")->execute([$rev, $t, $r['doc_id']]); continue; }
    if (in_array((string) ($d['visibility'] ?? 'shared'), ['private', 'all', 'custom'], true)) continue;
    if ($legacy === null) {
      $legacy = [];
      foreach ($pdo->query("SELECT doc_id, data FROM docs WHERE store = 'users' AND deleted = 0")->fetchAll() as $u) {
        $ud = json_decode((string) $u['data'], true); if (!is_array($ud) || !in_array((string) ($ud['role'] ?? ''), ['technician', 'department'], true)) continue;
        if (in_array('vault.read', (array) ($ud['extraPerms'] ?? []), true)) $legacy[] = (string) $u['doc_id'];
      }
    }
    $d['visibility'] = 'custom'; $d['audience'] = ['users' => $legacy, 'roles' => ['supervisor', 'support_manager'], 'groups' => []]; $d['legacy'] = 1;
    $rev = bump_rev();
    $pdo->prepare("UPDATE docs SET data = ?, rev = ?, updated_at = ? WHERE store = 'vault' AND doc_id = ? AND deleted = 0")->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $rev, $t, $r['doc_id']]);
  }
}
/** المتواجدون الآن. الموظف العادي لا يرى الصفحة التي يتصفحها غيره */
const STAFF_ROLES = ['supervisor', 'support_manager', 'technician'];
/** المتواجدون الآن. الموظف لا يحتاج إلا تواجد الفنيين والإداريين (حالة من يتابع بلاغه)، ولا يرى الصفحة التي يتصفحها غيره.
    كان كل جهاز يستلم قائمة كل المتواجدين مع كل نبضة: مع 1000 متصل يصبح ذلك 1000×1000 سجل كل 45 ثانية */
/* من يرى من في «المتواجدون»: الموظف لا شيء إطلاقاً، الفني الموظفين، الإداري الموظفين والفنيين، المشرف الجميع، وشاشة العرض الفريق.
   ومن لا يظهر في قائمة الفني أو الإداري من الفريق يصله نشاطه على البلاغات وحده (h=1 بلا صفحة)، ليبقى قفل «يعمل عليه الآن» دون أن يُعد أو يُعرض */
function presence_list(array $user): array {
  $role = (string) ($user['role'] ?? '');
  $sees = ['supervisor' => null, 'support_manager' => ['department', 'technician'], 'technician' => ['department'], 'monitor' => STAFF_ROLES];
  if (!array_key_exists($role, $sees)) return [];
  $show = $sees[$role];
  $st = db()->prepare("SELECT data FROM presence WHERE at > ?");
  $st->execute([now_ms() - PRESENCE_TTL]);
  $out = [];
  foreach ($st->fetchAll() as $row) {
    $v = json_decode($row['data'], true);
    if (!is_array($v)) continue;
    $r = (string) ($v['role'] ?? '');
    if ($show === null || in_array($r, $show, true)) { if ($role === 'monitor') unset($v['page']); $out[] = $v; continue; }
    if ($role !== 'monitor' && in_array($r, STAFF_ROLES, true)) $out[] = ['userId' => (string) ($v['userId'] ?? ''), 'role' => $r, 'at' => (int) ($v['at'] ?? 0), 'act' => (int) ($v['act'] ?? 0), 'h' => 1];
  }
  return $out;
}
function presence_count(array $user): int { $n = 0; foreach (presence_list($user) as $v) if (empty($v['h'])) $n++; return $n; }

function bump_rev(int $n = 1): int {
  $pdo = db();
  $pdo->prepare("UPDATE counters SET value = LAST_INSERT_ID(value + ?) WHERE name = 'rev'")->execute([$n]);
  return (int) $pdo->lastInsertId();
}

function current_rev(): int {
  $row = db()->query("SELECT value FROM counters WHERE name = 'rev'")->fetch();
  return (int) ($row['value'] ?? 0);
}

function token_of(): string {
  /* لا يُقبل الرمز في عنوان الرابط حتى لا يظهر في سجلات الخادم وسجل المتصفح */
  $t = $_SERVER['HTTP_X_TOKEN'] ?? '';
  if ($t === '') { $b = body(); $t = $b['token'] ?? ''; }
  return is_string($t) ? $t : '';
}

/** رمز الجلسة يُحفظ في قاعدة البيانات مجزّأً: تسريب نسخة احتياطية أو فتح الجدول لا يعطي رموزاً صالحة للدخول.
    المجزّأ يبدأ بحرف s فلا يشبه رمزاً حقيقياً (64 خانة ست عشرية)، فلا يُقبل لو قُدّم كما هو عبر مسار الجلسات القديمة */
function tok_hash(string $token): string { return 's' . substr(hash('sha256', 'sqapa-session|' . $token), 0, 63); }
/** رمز بصيغة الرموز الحقيقية (قبل التجزئة) */
function tok_raw_ok(string $token): bool { return strlen($token) === 64 && ctype_xdigit($token); }

function session_user(bool $required = true): ?array {
  global $CONFIG;
  $token = token_of();
  if ($token === '') { if ($required) fail('غير مصرح: لا يوجد رمز جلسة', 401); return null; }
  $st = db()->prepare("SELECT user_id, expires FROM sessions WHERE token = ?");
  $st->execute([tok_hash($token)]);
  $row = $st->fetch();
  /* جلسة فُتحت قبل التحديث (الرمز محفوظ كما هو): تُقبل مرة وتُحوَّل إلى المجزّأ، فلا يُطلب من أحد إعادة الدخول */
  if (!$row && tok_raw_ok($token)) {
    $st->execute([$token]); $row = $st->fetch();
    if ($row) db()->prepare("UPDATE sessions SET token = ? WHERE token = ?")->execute([tok_hash($token), $token]);
  }
  if (!$row || (int) $row['expires'] < now_ms()) { if ($required) fail('انتهت الجلسة، سجّل الدخول من جديد', 401); return null; }
  $doc = doc_get('users', (string) $row['user_id']);
  if (!$doc || !empty($doc['deleted'])) { if ($required) fail('الحساب غير موجود', 401); return null; }
  $user = json_decode($doc['data'], true) ?: [];
  if (($user['active'] ?? 1) == 0) { if ($required) fail('الحساب موقوف', 403); return null; }
  $user['id'] = (string) $row['user_id'];
  /* شاشة العرض تعمل طوال اليوم دون أحد أمامها: تتجدد جلستها ما دامت تعمل (تسأل الخادم كل دقيقة)،
     وكانت تعود إلى صفحة الدخول بعد انتهاء مدة الجلسة (12 ساعة افتراضاً) فلا يظهر عليها شيء */
  if (($user['role'] ?? '') === 'monitor') {
    $ttl = max(1, (int) setting('sessionHours', 12)) * 3600 * 1000;
    if ((int) $row['expires'] - now_ms() < $ttl / 2) db()->prepare("UPDATE sessions SET expires = ? WHERE token = ?")->execute([now_ms() + $ttl, tok_hash($token)]);
  }
  return $user;
}

/** أول تجهيز لخادم فارغ (بلا أي مستخدم) يُقبل من جهاز الخادم نفسه فقط، إلا إن سمح به المسؤول من أي جهاز ('allow_remote_setup' => true في config.php).
    كان أي جهاز على الشبكة يستطيع قبل أول استخدام إنشاء حساب مشرف لنفسه */
function setup_allowed(): bool {
  global $CONFIG;
  if (!empty($CONFIG['allow_remote_setup'])) return true;
  $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
  return $ip === '::1' || strpos($ip, '127.') === 0 || strpos($ip, '::ffff:127.') === 0;
}
function server_empty(): bool { return !(bool) db()->query("SELECT 1 FROM docs WHERE store = 'users' AND deleted = 0 LIMIT 1")->fetchColumn(); }

const SETUP_LOCAL_MSG = 'الخادم جديد ولم يُجهَّز بعد. افتح النظام أول مرة من جهاز الخادم نفسه (http://localhost/…)، أو اسمح بالتجهيز من أي جهاز بالإعداد allow_remote_setup في config.php';

/** العدادات التي تحجزها الواجهة. غيرها لا يُنشأ (كان يمكن إنشاء عدادات بلا حد أو القفز بأرقام البلاغات) */
const SEQ_NAMES = ['ticket', 'item', 'loan', 'voucher', 'extmaint', 'mtrack', 'card'];

/** هل يحق لصاحب نطاق «بياناته فقط» تنزيل هذا الملف؟ ما رفعه بنفسه، أو مرفق بلاغ هو صاحبه */
function file_visible(array $u, string $fid, array $row): bool {
  $me = (string) ($u['id'] ?? '');
  if ((string) ($row['owner'] ?? '') !== '' && (string) $row['owner'] === $me) return true;
  $st = db()->prepare("SELECT data FROM docs WHERE store = 'attachments' AND deleted = 0 AND data LIKE ? LIMIT 20");
  $st->execute(['%"fileId":"' . addcslashes($fid, '%_\\') . '"%']);
  foreach ($st->fetchAll() as $r) {
    $d = json_decode((string) $r['data'], true);
    if (!is_array($d) || (string) ($d['fileId'] ?? '') !== $fid) continue;
    if ((string) ($d['userId'] ?? '') === $me) return true;
    $t = doc_get('tickets', (string) ($d['ticketId'] ?? ''));
    if ($t && !(int) $t['deleted'] && (string) ((json_decode((string) $t['data'], true) ?: [])['requesterId'] ?? '') === $me) return true;
  }
  return false;
}

/** ملف خط مسجل في meta/vfonts: يُحمَّل في كل جهاز (منها أجهزة الموظفين لمعاينة سنداتهم) */
function vfont_file(string $fid): bool {
  $r = doc_get('meta', 'vfonts'); if (!$r || (int) $r['deleted']) return false;
  $d = json_decode((string) $r['data'], true); $list = is_array($d['value']['list'] ?? null) ? $d['value']['list'] : [];
  foreach ($list as $x) if (is_array($x) && (string) ($x['fileId'] ?? '') === $fid) return true;
  return false;
}

function doc_get(string $store, string $id): ?array {
  $st = db()->prepare("SELECT store, doc_id, rev, deleted, data FROM docs WHERE store = ? AND doc_id = ?");
  $st->execute([$store, $id]);
  $row = $st->fetch();
  return $row ?: null;
}

/** إعداد عام من meta/settings (يُقرأ مرة واحدة لكل طلب) */
function setting(string $k, $def = null) {
  static $v = null;
  if ($v === null) { $d = doc_get('meta', 'settings'); $j = ($d && !(int) $d['deleted']) ? (json_decode((string) $d['data'], true) ?: []) : []; $v = is_array($j['value'] ?? null) ? $j['value'] : []; }
  return array_key_exists($k, $v) ? $v[$k] : $def;
}
/** سياسة إلزام تغيير كلمة المرور المؤقتة عند أول دخول: معطّلة افتراضياً، ويفعّلها المشرف من الإعدادات */
function pw_force(): bool { return !empty(setting('pwForce', 0)); }

/** الحسابات التي تحمل اسم الدخول نفسه (الأصل حساب واحد؛ قد توجد نسخ مكررة قديمة من قبل فرض التفرد) */
function find_users_by_username(string $username): array {
  $want = lc(trim($username));
  try {
    $st = db()->prepare("SELECT doc_id, data FROM docs WHERE store = 'users' AND deleted = 0 AND LOWER(TRIM(JSON_UNQUOTE(JSON_EXTRACT(data, '$.username')))) = ?");
    $st->execute([$want]);
    $rows = $st->fetchAll();
  } catch (Throwable $e) {
    /* MySQL قديم بلا دوال JSON */
    $rows = db()->query("SELECT doc_id, data FROM docs WHERE store = 'users' AND deleted = 0")->fetchAll();
  }
  $out = [];
  foreach ($rows as $row) { $u = json_decode((string) $row['data'], true) ?: []; if (lc(trim((string) ($u['username'] ?? ''))) === $want) $out[] = [(string) $row['doc_id'], $u]; }
  return $out;
}
/** تجزئة وهمية بالكلفة نفسها للاسم غير الموجود (تتساوى أزمنة الرد) */
const DUMMY_PASS = ['algo' => 'pbkdf2-sha256', 'iter' => 100000, 'salt' => '5f1c0a9e3b7d2c4a8e6f1b3d5c7a9e0f', 'hash' => '0000000000000000000000000000000000000000000000000000000000000000'];

/** الحقول التي لا تُرسل للعملاء */
function strip_user(array $data): array { unset($data['pass']); return $data; }
/** سجل مستخدم آخر كما يراه الموظف أو شاشة العرض: بلا الرقم العسكري واسم الدخول (وهو الرقم العسكري لمن استُورد) وآخر دخول؛
    ويبقى للفنيين ما يلزم الإسناد التلقائي والتواصل (الفئات والصلاحيات والهاتف) */
function strip_user_public(array $d): array {
  unset($d['pass'], $d['militaryNo'], $d['username'], $d['lastLoginAt'], $d['passChangedAt'], $d['mustChangePassword'], $d['pwTemp'], $d['imported'], $d['profilePending'], $d['selfEditLock']);
  if (!in_array($d['role'] ?? '', ['technician', 'support_manager', 'supervisor'], true)) unset($d['phone'], $d['email'], $d['extraPerms'], $d['deniedPerms'], $d['categories']);
  return $d;
}

/* ── الصلاحيات: نسخة مطابقة لما في الواجهة، حتى لا يعتمد الأمان على المتصفح وحده ── */
const TECH_PERMS = ['dashboard', 'tickets.view', 'tickets.create', 'tickets.work', 'tickets.all', 'kb.read', 'forms', 'profile', 'notifications', 'users.password', 'chat.answer', 'worklog'];
function role_perms(string $role): array {
  switch ($role) {
    case 'department': return ['dashboard', 'tickets.view', 'tickets.create', 'kb.read', 'forms', 'profile', 'notifications'];
    case 'technician': return array_merge(TECH_PERMS, ['vault.read', 'vault.manage', 'maint.work', 'leaderboard', 'leaves', 'cards']);
    case 'support_manager': return array_merge(TECH_PERMS, ['reports', 'worklog.all', 'works', 'vault.read', 'vault.manage', 'extmaint.read', 'extmaint.manage', 'maint.work', 'leaderboard', 'leaves', 'leaves.manage', 'cards', 'cards.manage']);
    case 'supervisor': return ['*'];
    case 'monitor': return ['monitor'];
  }
  return [];
}
function can(array $u, string $perm): bool {
  $role = (string) ($u['role'] ?? 'department');
  if ($role === 'monitor') return $perm === 'monitor';
  $p = role_perms($role);
  if (in_array('*', $p, true)) return true;
  if (in_array($perm, (array) ($u['deniedPerms'] ?? []), true)) return false;
  return in_array($perm, $p, true) || in_array($perm, (array) ($u['extraPerms'] ?? []), true);
}
function can_any(array $u, array $perms): bool { foreach ($perms as $p) if (can($u, $p)) return true; return false; }
function is_sup(array $u): bool { return ($u['role'] ?? '') === 'supervisor'; }

/** من يحق له تعيين كلمة مرور لغيره (مطابق للواجهة) */
function can_set_password(array $actor, array $target): bool {
  if (($actor['id'] ?? '') === ($target['id'] ?? '')) return false;
  if (is_sup($actor) || can($actor, 'users.manage')) return true;
  if (!can($actor, 'users.password')) return false;
  if (($actor['role'] ?? '') === 'support_manager') return in_array($target['role'] ?? '', ['department', 'technician'], true);
  if (in_array($actor['role'] ?? '', ['technician', 'department'], true)) return ($target['role'] ?? '') === 'department';
  return false;
}

/** حقول لا يغيّرها صاحب الحساب بنفسه */
const USER_PROTECTED = ['role', 'username', 'active', 'extraPerms', 'deniedPerms', 'categories', 'system', 'name', 'militaryNo', 'rankId', 'createdAt', 'imported', 'demo', 'passChangedAt', 'selfEditLock'];
/** البيانات الشخصية التي يعدّلها صاحب الحساب بنفسه حسب سياسة المشرف (selfEdit في الإعدادات). الهاتف خارجها: يعدّله صاحبه دائماً */
const SELF_EDIT_FIELDS = ['name', 'rankId', 'militaryNo', 'email'];
/** قيمة حقل شخصي كما يرسلها صاحبه: نص مقصوص، ورتبة موجودة، وبريد صحيح */
function self_val(string $k, $v): string {
  $s = trim(cut(is_scalar($v) ? (string) $v : '', 120));
  if ($k === 'rankId' && $s !== '' && !doc_data('ranks', $s)) return '';
  if ($k === 'email' && $s !== '' && !filter_var($s, FILTER_VALIDATE_EMAIL)) return '';
  return $s;
}
/** سياسة التعديل الذاتي لحساب: off أو approval أو on، وحقولها. القفل على الحساب يعطّلها له وحده */
function self_policy(array $acct): array {
  $sp = setting('selfEdit', []); $sp = is_array($sp) ? $sp : [];
  $mode = in_array($sp['mode'] ?? '', ['on', 'approval'], true) ? (string) $sp['mode'] : 'off';
  if (!empty($acct['selfEditLock'])) $mode = 'off';
  $fields = array_values(array_intersect(SELF_EDIT_FIELDS, array_map('strval', (array) ($sp['fields'] ?? []))));
  return [$mode, $mode === 'off' ? [] : $fields];
}

/**
 * يقرر مصير عملية كتابة واحدة: يعيد البيانات المسموح حفظها، أو null للرفض.
 * $old = السجل الحالي على الخادم (أو null)، $new = ما أرسله المتصفح.
 */
/** قفل حذف الأجهزة: يرفض حذف الأصناف والوحدات للجميع حتى يُفتح */
function inv_del_locked(): bool {
  $d = doc_get('meta', 'inv:lock');
  if (!$d || (int) $d['deleted']) return false;
  $v = json_decode((string) $d['data'], true) ?: [];
  return !empty(($v['value'] ?? [])['del']);
}
/** السجل الحالي (من الخادم، أو من الدفعة نفسها إن أُنشئ فيها للتو) */
function doc_data(string $store, string $id): ?array {
  if ($id === '') return null;
  $r = doc_get($store, $id);
  if ($r && !(int) $r['deleted']) { $d = json_decode((string) $r['data'], true); if (is_array($d)) return $d; }
  $b = $GLOBALS['PUSH_BATCH'][$store . '|' . $id] ?? null;
  return is_array($b) ? $b : null;
}
/** مفتاح السجل من بياناته، كما يحسبه المتصفح لكل جدول */
const DOC_KEYS = ['meta' => ['key'], 'handles' => ['key'], 'stock' => ['warehouseId', 'itemId'], 'deptStock' => ['departmentId', 'itemId'], 'unitStock' => ['unitId', 'itemId']];
function doc_key(string $store, array $data): string {
  return implode('|', array_map(fn($k) => (string) ($data[$k] ?? ''), DOC_KEYS[$store] ?? ['id']));
}
/** السجل بعد هذه الدفعة (منها إن وُجد فيها، وإلا من الخادم): لفحص الموضع الجديد لا القديم */
function doc_next(string $store, string $id): ?array {
  if ($id === '') return null;
  $b = $GLOBALS['PUSH_BATCH'][$store . '|' . $id] ?? null;
  return is_array($b) ? $b : doc_data($store, $id);
}

/*
 * رئاسة الهيكل: من عُيّن رئيساً لإدارة (headId) يدير كل فروعها وحساباتها، ورئيس الفرع يدير ما تحت فرعه.
 * الموضع الذي يرأسه (وليس فوقه ما يرأسه) يعدّل بياناته فقط: لا يحذفه ولا ينقله ولا يغيّر رئيسه.
 */
function org_heads_any(array $u): bool {
  static $memo = [];
  $me = (string) ($u['id'] ?? ''); if ($me === '') return false;
  if (isset($memo[$me])) return $memo[$me];
  try {
    $st = db()->prepare("SELECT 1 FROM docs WHERE store IN ('departments', 'deptUnits') AND deleted = 0 AND JSON_UNQUOTE(JSON_EXTRACT(data, '$.headId')) = ? LIMIT 1");
    $st->execute([$me]);
    return $memo[$me] = (bool) $st->fetchColumn();
  } catch (Throwable $e) {
    foreach (db()->query("SELECT data FROM docs WHERE store IN ('departments', 'deptUnits') AND deleted = 0")->fetchAll() as $r) {
      $d = json_decode((string) $r['data'], true);
      if (is_array($d) && (string) ($d['headId'] ?? '') === $me) return $memo[$me] = true;
    }
    return $memo[$me] = false;
  }
}
/** هل الموضع (الإدارة كلها، أو فرع فيها) ضمن رئاسة المستخدم؟ يصعد من الفرع إلى أعلاه */
function org_covers(array $u, string $depId, string $unitId = ''): bool {
  $me = (string) ($u['id'] ?? ''); if ($me === '' || $depId === '') return false;
  $d = doc_data('departments', $depId);
  if ($d && (string) ($d['headId'] ?? '') === $me) return true;
  $seen = [];
  for ($id = $unitId; $id !== '' && count($seen) < 15 && !isset($seen[$id]);) {
    $seen[$id] = 1; $x = doc_data('deptUnits', $id); if (!$x) return false;
    if ((string) ($x['headId'] ?? '') === $me) return true;
    $id = (string) ($x['parentId'] ?? '');
  }
  return false;
}
/** موضع متسق: الإدارة موجودة، والفرع (إن وُجد) من الإدارة نفسها */
function org_place_ok(string $depId, string $unitId): bool {
  if ($depId === '' || !doc_next('departments', $depId)) return false;
  if ($unitId === '') return true;
  $x = doc_next('deptUnits', $unitId);
  return $x && (string) ($x['departmentId'] ?? '') === $depId;
}
/** كتابة رئيس على فرع: موضعه القديم والجديد ضمن رئاسته، والفرع الذي يرأسه تُعدَّل بياناته فقط */
function org_unit_write(array $u, ?array $old, ?array $new): bool {
  $pos = fn(array $x) => [(string) ($x['departmentId'] ?? ''), (string) ($x['parentId'] ?? '')];
  $under = fn(array $x) => org_covers($u, ...$pos($x));
  if ($old && !$under($old)) {
    if (!$new || (string) ($old['headId'] ?? '') !== (string) ($u['id'] ?? '')) return false;
    return $pos($new) === $pos($old) && (string) ($new['headId'] ?? '') === (string) ($old['headId'] ?? '');
  }
  return !$new || (org_place_ok(...$pos($new)) && $under($new));
}

const INV_STORES = ['items', 'stock', 'deptStock', 'unitStock', 'workstations', 'deptLends', 'movements', 'loans', 'assets', 'vouchers', 'maintenance'];
const INV_PERMS = ['inventory.manage', 'inventory.move', 'loans.manage', 'custody.direct', 'extmaint.manage', 'settings'];
const TICKET_STAFF = ['tickets.work', 'tickets.manage'];
/** فني صالح للإسناد التلقائي: نشط، يعمل على البلاغات، ومسؤول عن فئة البلاغ */
function valid_auto_assignee(string $uid, string $cat): bool {
  if ($uid === '') return false;
  $u = doc_data('users', $uid); if (!$u || ($u['active'] ?? 1) == 0) return false;
  $u['id'] = $uid;
  return can($u, 'tickets.work') && in_array($cat, (array) ($u['categories'] ?? []), true);
}
/** يُبقي حقلاً كما هو على الخادم (أو يحذفه إن لم يكن موجوداً) */
function keep_fields(array $merged, ?array $old, array $keys): array {
  foreach ($keys as $k) { if ($old !== null && array_key_exists($k, $old)) $merged[$k] = $old[$k]; else unset($merged[$k]); }
  return $merged;
}

/** مفتاح الرقم العسكري الموحّد (مطابق لواجهة النظام): أرقام لاتينية، بلا مسافات، أحرف صغيرة */
function mil_key(string $s): string {
  $map = ['٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4', '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
          '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9'];
  return lc(preg_replace('/\s+/', '', strtr($s, $map)));
}
/** تعبير SQL يحوّل الرقم العسكري المخزّن إلى الصيغة الموحّدة نفسها (أرقام عربية-هندية + إزالة المسافة + أحرف صغيرة) */
function mil_sql(string $col): string {
  $expr = "JSON_UNQUOTE(JSON_EXTRACT($col, '$.militaryNo'))";
  foreach (['٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4', '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9'] as $a => $b) $expr = "REPLACE($expr, '$a', '$b')";
  return "LOWER(REPLACE($expr, ' ', ''))";
}
/** هل يوجد مستخدم آخر (غير $id) باسم الدخول نفسه أو الرقم العسكري نفسه؟ تفرُّد يفرضه الخادم لا المتصفح وحده */
function user_dup_exists(string $id, string $username, string $milk): bool {
  if ($username === '' && $milk === '') return false;
  $conds = []; $args = [$id];
  if ($username !== '') { $conds[] = "LOWER(JSON_UNQUOTE(JSON_EXTRACT(data, '$.username'))) = ?"; $args[] = $username; }
  if ($milk !== '') { $conds[] = mil_sql('data') . ' = ?'; $args[] = $milk; }
  try {
    $st = db()->prepare("SELECT 1 FROM docs WHERE store = 'users' AND deleted = 0 AND doc_id <> ? AND (" . implode(' OR ', $conds) . ') LIMIT 1');
    $st->execute($args);
    return (bool) $st->fetchColumn();
  } catch (Throwable $e) {
    /* MySQL قديم بلا دوال JSON: مسح في PHP (كتابات المستخدمين قليلة) */
    try {
      foreach (db()->query("SELECT doc_id, data FROM docs WHERE store = 'users' AND deleted = 0")->fetchAll() as $r) {
        if ((string) $r['doc_id'] === $id) continue;
        $d = json_decode((string) $r['data'], true); if (!is_array($d)) continue;
        if ($username !== '' && lc(trim((string) ($d['username'] ?? ''))) === $username) return true;
        if ($milk !== '' && mil_key((string) ($d['militaryNo'] ?? '')) === $milk) return true;
      }
    } catch (Throwable $e2) { /* تعذّر الفحص: لا نمنع الكتابة حتى لا نعطّل النظام */ }
    return false;
  }
}

function authorize(array $user, string $store, ?array $old, $new, bool $deleted) {
  /* تفرُّد اسم الدخول والرقم العسكري: يُفرض على الخادم لكل الأدوار (المشرف أيضاً)، فلا يُسجَّل حساب يصطدم بآخر حتى لو تجاوز أحدٌ المتصفح */
  if ($store === 'users' && !$deleted && is_array($new)) {
    $uid = (string) ($new['id'] ?? ($old['id'] ?? ''));
    /* يُفحص الاسم والرقم حين يُنشأ الحساب أو تتغير قيمتهما فقط: التكرار القديم (من قبل فرض التفرد) لا يقفل الحسابين عن أي تعديل،
       فيستطيع المشرف إيقاف أحدهما أو تعديل بياناته، ولا يُقبل تكرار جديد أبداً */
    $un = lc(trim((string) ($new['username'] ?? ''))); $mk = mil_key((string) ($new['militaryNo'] ?? ''));
    $o = is_array($old) ? $old : [];
    if (user_dup_exists($uid, $un !== lc(trim((string) ($o['username'] ?? ''))) ? $un : '', $mk !== mil_key((string) ($o['militaryNo'] ?? '')) ? $mk : '')) return null;
  }
  if ($deleted && in_array($store, ['items', 'assets'], true) && inv_del_locked()) return null;
  if ($store === 'meta') {
    $lk = (string) ((is_array($new) ? ($new['key'] ?? '') : '') ?: ($old['key'] ?? ''));
    if ($lk === 'inv:lock' || $lk === 'custody:direct') return (is_sup($user) || can($user, 'custody.lock')) ? $new : null;
  }
  if (is_sup($user)) return $new;
  $role = (string) ($user['role'] ?? 'department');
  $me = (string) ($user['id'] ?? '');
  /* شاشة العرض للقراءة فقط: لا تكتب إلا تواجدها */
  if ($role === 'monitor') { $k = (string) ((is_array($new) ? ($new['key'] ?? '') : '') ?: (($old ?? [])['key'] ?? '')); return $store === 'meta' && $k === 'presence:' . $me ? $new : null; }
  $data = is_array($new) ? $new : [];

  switch ($store) {
    case 'users': {
      $target = $old ?: $data;
      $privileged = in_array($target['role'] ?? '', ['supervisor', 'support_manager'], true) || in_array($data['role'] ?? '', ['supervisor', 'support_manager'], true) || !empty($target['system']);
      /* «إدارة المستخدمين» تعدّل الحسابات، أما الصلاحيات الإضافية والمسحوبة فيمنحها المشرف وحده كما في الواجهة.
         كان الخادم يقبلها من أي مدير مستخدمين، ولو على حسابه هو، فيمنح نفسه «الإعدادات» */
      if (can($user, 'users.manage') && !$privileged) return is_array($new) ? keep_fields($new, $old, ['extraPerms', 'deniedPerms']) : $new;
      if ($deleted || !$old) return null;
      $merged = $old;
      if (($old['id'] ?? '') === ($user['id'] ?? '')) {
        /* صاحب الحساب: الملف الشخصي وكلمة مروره فقط */
        foreach ($data as $k => $v) if (!in_array($k, USER_PROTECTED, true) && $k !== 'mustChangePassword' && $k !== 'pass' && $k !== 'passChangedAt') $merged[$k] = $v;
        /* البيانات الشخصية حسب سياسة المشرف: مباشرة لحقولها في وضع «مسموح»، وإلا تبقى كما هي (البريد كان يُكتب دون قيد) */
        [$smode, $sfields] = self_policy($old);
        foreach (SELF_EDIT_FIELDS as $k) {
          if ($smode === 'on' && in_array($k, $sfields, true) && array_key_exists($k, $data)) { $val = self_val($k, $data[$k]); $merged[$k] = $k === 'name' && $val === '' ? ($old['name'] ?? '') : $val; }
          elseif (array_key_exists($k, $old)) $merged[$k] = $old[$k]; else unset($merged[$k]);
        }
        /* طلب التعديل المعلق: يُرسل في وضع «بموافقة المشرف» بحقول السياسة وحدها، ويسحبه صاحبه بإرسال null */
        $pp = array_key_exists('profilePending', $data) ? $data['profilePending'] : ($old['profilePending'] ?? null);
        if (empty($pp)) unset($merged['profilePending']);
        elseif ($pp !== ($old['profilePending'] ?? null)) {
          $ch = [];
          if ($smode === 'approval' && is_array($pp) && is_array($pp['changes'] ?? null)) foreach ($pp['changes'] as $k => $v) { $k = (string) $k; if (!in_array($k, $sfields, true)) continue; $val = self_val($k, $v); if ($k === 'name' && $val === '') continue; if ($val !== (string) ($old[$k] ?? '')) $ch[$k] = $val; }
          if ($ch) { $from = []; foreach ($ch as $k => $v) $from[$k] = (string) ($old[$k] ?? ''); $merged['profilePending'] = ['changes' => $ch, 'from' => $from, 'at' => now_ms()]; }
          elseif (!empty($old['profilePending'])) $merged['profilePending'] = $old['profilePending']; else unset($merged['profilePending']);
        }
        /* الصورة الشخصية حسب سياسة المشرف: صورة جديدة تُحفظ مباشرة إن كانت «مسموحة للجميع» فقط، وبموافقته تبقى طلباً معلقاً،
           ومعطّلة لا يُحفظ شيء. كانت تُكتب مباشرة لمن يرسلها خارج الواجهة. إزالة الصورة متاحة دائماً */
        $pol = (string) setting('avatars', 'off');
        $keep = function (string $k) use (&$merged, $old) { if (array_key_exists($k, $old)) $merged[$k] = $old[$k]; else unset($merged[$k]); };
        if ($pol !== 'on' && !empty($merged['avatar']) && ($merged['avatar'] ?? '') !== ($old['avatar'] ?? '')) $keep('avatar');
        if ($pol === 'off' && !empty($merged['avatarPending']) && ($merged['avatarPending'] ?? '') !== ($old['avatarPending'] ?? '')) $keep('avatarPending');
        return $merged;
      }
      $any = false;
      /* توزيع الحسابات على الهيكل: الإدارة والقسم فقط */
      if (can_any($user, ['org.manage', 'org.assign', 'users.manage'])) { foreach (['departmentId', 'unitId', 'orgText'] as $k) if (array_key_exists($k, $data)) $merged[$k] = $data[$k]; $any = true; }
      elseif (org_heads_any($user)) {
        /* رئيس الإدارة أو الفرع: ينقل الحسابات داخل رئاسته، ويضم إليها من بلا إدارة، ويخرج منها */
        $from = [(string) ($old['departmentId'] ?? ''), (string) ($old['unitId'] ?? '')];
        $to = [(string) ($data['departmentId'] ?? $from[0]), (string) ($data['unitId'] ?? $from[1])];
        if ($to[0] === '') $to[1] = '';
        $free = $from[0] === '' || !doc_data('departments', $from[0]);
        if ($to !== $from) {
          if (!$free && !org_covers($user, ...$from)) return null;
          if ($to[0] !== '' ? !(org_place_ok(...$to) && org_covers($user, ...$to)) : $free) return null;
          [$merged['departmentId'], $merged['unitId']] = $to;
          $merged['orgText'] = $to[0] !== '' ? '' : (string) ($data['orgText'] ?? ($old['orgText'] ?? ''));
          $any = true;
        }
      }
      /* تحديد مسؤولي الفئات من إدارة البلاغات */
      if (can_any($user, ['categories.manage', 'settings'])) { $merged['categories'] = $data['categories'] ?? ($old['categories'] ?? []); $any = true; }
      if (!$any) return null;
      $merged['updatedAt'] = $data['updatedAt'] ?? ($old['updatedAt'] ?? 0);
      return $merged;
    }
    case 'categories': return can_any($user, ['settings', 'categories.manage', 'categories.docs']) ? $new : null;
    case 'departments': {
      if (can_any($user, ['settings', 'org.manage', 'users.manage'])) return $new;
      /* رئيس الإدارة: يعدّل بيانات إدارته، ولا يحذفها ولا يغيّر رئيسها ولا ينشئ إدارات */
      if ($deleted || !$old || (string) ($old['headId'] ?? '') !== $me) return null;
      return (string) ($data['headId'] ?? '') === $me ? $new : null;
    }
    case 'deptUnits': return can_any($user, ['settings', 'org.manage']) || org_unit_write($user, $old, $deleted ? null : $data) ? $new : null;
    /* سجل تغييرات الهيكل: يُضاف باسم صاحب الجلسة، ولا يتغير منه إلا علامة التراجع، ولا يُحذف */
    case 'orgLog': {
      if ($deleted) return null;
      if (!$old) return can_any($user, ['org.manage', 'org.assign', 'users.manage', 'settings']) || org_heads_any($user) ? array_merge($data, ['userId' => $me, 'undoneAt' => 0]) : null;
      if (!can_any($user, ['org.manage', 'settings']) && (string) ($old['userId'] ?? '') !== $me) return null;
      return array_merge($old, ['undoneAt' => (int) ($data['undoneAt'] ?? 0), 'undoneBy' => $me]);
    }
    case 'locations': return can_any($user, ['settings', 'users.manage', 'inventory.manage']) ? $new : null;
    case 'ranks': case 'printers': case 'warehouses': case 'itemCategories': return can_any($user, ['settings', 'inventory.manage']) ? $new : null;
    case 'forms': {
      if (can_any($user, ['settings', 'forms.manage', 'users.manage'])) return $new;
      /* «إخفاء المستندات»: إظهار النموذج وإخفاؤه فقط (كان يُرفض فيعود كما كان) */
      if (!can($user, 'forms.hide') || $deleted || !$old) return null;
      return array_merge($old, ['hidden' => empty($data['hidden']) ? 0 : 1, 'updatedAt' => $data['updatedAt'] ?? ($old['updatedAt'] ?? 0)]);
    }
    case 'settings': return can($user, 'settings') ? $new : null;
    case 'surveys': return can($user, 'surveys.manage') ? $new : null;
    case 'extmaint': return can($user, 'extmaint.manage') ? $new : null;
    case 'leaves': return leave_write($user, $old, $new, $deleted);
    /* قسم الإرسال إلى الصيانة: الكتابة لمن يملك إدارته فقط، والعرض وحده لا يكتب شيئاً */
    case 'mtrack': return can($user, 'mtrack.manage') ? $new : null;
    /* بطاقات الدخول والخروج: الإصدار والطباعة وإعادة الطباعة لمن يملك «إصدار البطاقات»، والحذف النهائي لمن يدير القسم.
       رقم البطاقة ووقت إصدارها ومُصدرها لا تتغير بعد الإنشاء */
    case 'accessCards': {
      if (!can_any($user, ['cards', 'cards.manage'])) return null;
      if ($deleted) return can($user, 'cards.manage') ? $new : null;
      if ($old) return keep_fields($data, $old, ['number', 'issuedAt', 'issuedBy', 'createdAt']);
      return $new;
    }
    /* الملاحظات: الإضافة والتعديل لمن يملك «إضافة الملاحظات وتعديلها» ويرى الملاحظة. من يرى الملاحظة يعدّل محتواها (مثل إنجاز مهمة)،
       ومن يراها ومدتها وكاتبها لا يغيّرها إلا كاتبها. والحذف لكاتبها (وللمشرف) */
    case 'vault': {
      if (!can($user, 'vault.manage')) return null;
      if ($old) {
        $author = (string) ($old['createdBy'] ?? '') === $me;
        if (!$author && !note_visible($old, $user)) return null;
        if ($deleted) return $author ? $new : null;
        if (!$author) return ($old['visibility'] ?? 'shared') === 'private' ? null : keep_fields($data, $old, ['visibility', 'audience', 'until', 'createdBy', 'createdAt', 'legacy', 'alert', 'days', 'alertTime', 'onlyDays', 'showFrom']);
        return note_clean(keep_fields($data, $old, ['createdBy', 'createdAt']));
      }
      if ($deleted) return null;
      $data['createdBy'] = $me;
      return note_clean($data);
    }
    /* تأكيد الاطلاع على ملاحظة: يكتبه صاحبه لنفسه فقط، لملاحظة تصله، بوقت الخادم */
    case 'noteReads': {
      if ($deleted || !can($user, 'vault.read')) return null;
      $nid = (string) ($data['noteId'] ?? '');
      if ($nid === '' || (string) ($data['userId'] ?? '') !== $me || (string) ($data['id'] ?? '') !== "$nid:$me") return null;
      $n = doc_data('vault', $nid); if (!$n || !note_visible($n, $user)) return null;
      return ['id' => "$nid:$me", 'noteId' => $nid, 'userId' => $me, 'at' => now_ms(), 'updatedAt' => now_ms()];
    }
    /* مجموعات الملاحظات: يراها كل من يصل إلى الملاحظات، ويعدّلها ويحذفها منشئها (والمشرف) */
    case 'noteGroups': {
      if (!can($user, 'vault.manage')) return null;
      if ($old && (string) ($old['createdBy'] ?? '') !== $me) return null;
      if ($deleted) return $old ? $new : null;
      $data = $old ? keep_fields($data, $old, ['createdBy', 'createdAt']) : array_merge($data, ['createdBy' => $me]);
      $data['name'] = cut(trim((string) ($data['name'] ?? '')), 80);
      if ($data['name'] === '') return null;
      $data['members'] = array_values(array_slice(array_unique(array_filter(array_map('strval', (array) ($data['members'] ?? [])), fn($v) => $v !== '')), 0, 3000));
      return $data;
    }
    case 'surveyResponses': {
      if ($deleted) return can($user, 'surveys.manage') ? $new : null;
      $me = (string) ($user['id'] ?? ''); $sid = (string) ($data['surveyId'] ?? ''); $rid = (string) ($data['id'] ?? ''); $uid = (string) ($data['userId'] ?? '');
      if ($sid === '' || strpos($rid, $sid . ':') !== 0) return null;
      $s = survey_doc($sid); if (!$s) return null;
      if (!empty($s['anonymous'])) {
        /* مجهول الهوية: بلا اسم، وبمعرّف لا يدل على صاحبه، ومرة واحدة فقط */
        if ($uid !== '' || $old || $rid === "$sid:$me") return null;
        if (doc_get('surveyMarks', "$sid:$me")) return null;
        return survey_open_for($s, $user) ? $new : null;
      }
      if ($uid !== $me || $rid !== "$sid:$me") return null;
      if ($old) return ((string) ($old['userId'] ?? '') === $me && survey_open_for($s, $user, true)) ? $new : null;
      return survey_open_for($s, $user) ? $new : null;
    }
    case 'surveyMarks': {
      if ($deleted) return can($user, 'surveys.manage') ? $new : null;
      $me = (string) ($user['id'] ?? ''); $sid = (string) ($data['surveyId'] ?? '');
      if ((string) ($data['userId'] ?? '') !== $me || (string) ($data['id'] ?? '') !== "$sid:$me") return null;
      return doc_get('surveyMarks', "$sid:$me") ? $new : null;
    }
    case 'replies': {
      $me = (string) ($user['id'] ?? ''); $tgt = $old ?: $data;
      if (($tgt['scope'] ?? '') === 'all' || ($data['scope'] ?? '') === 'all') return can_any($user, ['replies.manage', 'users.manage']) ? $new : null;
      return ((string) ($tgt['userId'] ?? '') === $me && (!$old || (string) ($old['userId'] ?? '') === $me)) ? $new : null;
    }
    /* الإشعارات: يُنشئها النظام لأي مستخدم، لكن لا يحذفها إلا صاحبها */
    case 'notifications': {
      if (!$old) return $deleted ? null : $new;
      return (string) ($old['userId'] ?? '') === $me && ($deleted || (string) ($data['userId'] ?? '') === $me) ? $new : null;
    }
    case 'meta': {
      $key = (string) ($data['key'] ?? ($old['key'] ?? ''));
      if ($key === 'settings') {
        if (can($user, 'settings')) return $new;
        /* «النسخ الاحتياطي»: جدول النسخ التلقائي وحده من الإعدادات (كان حفظه يُرفض) */
        if (!can($user, 'backup.manage') || $deleted || !$old || !is_array($data['value']['backupPlan'] ?? null)) return null;
        $m = $old; $m['value'] = (array) ($old['value'] ?? []); $m['value']['backupPlan'] = $data['value']['backupPlan'];
        return $m;
      }
      if ($key === 'imglib') return can_any($user, ['settings', 'categories.manage']) ? $new : null;
      if ($key === 'catstyle') return can_any($user, ['settings', 'categories.manage']) ? $new : null;
      /* بنك محتوى نماذج البلاغات: خانات يحفظها من يدير الفئات لتُستخدم في غيرها */
      if ($key === 'formbank') return can_any($user, ['settings', 'categories.manage']) ? $new : null;
      if ($key === 'navhide') return can_any($user, ['settings', 'nav.manage']) ? $new : null;
      if ($key === 'ratingcfg') return can_any($user, ['settings', 'ratings.manage']) ? $new : null;
      if ($key === 'xmcfg') return can_any($user, ['settings', 'extmaint.manage']) ? $new : null;
      if ($key === 'mtcfg') return can_any($user, ['settings', 'mtrack.manage']) ? $new : null;
      /* قالب بطاقة الدخول والخروج (النصوص والشعار ومعايرة الطابعة) وصورة خلفيتها المرفوعة */
      if ($key === 'cardcfg' || $key === 'cardbg') return can_any($user, ['settings', 'cards.manage']) ? $new : null;
      if ($key === 'navnames') return can_any($user, ['settings', 'nav.manage']) ? $new : null;
      if ($key === 'invkits') return can_any($user, ['settings', 'inventory.manage']) ? $new : null;
      /* ترتيب الطابعات وأحبارها في «تصفح المخزن» */
      if ($key === 'inkord') return can_any($user, ['settings', 'inventory.manage']) ? $new : null;
      /* آخر اعتماد لنموذج أجهزة: نسخة ما قبله للتراجع */
      if ($key === 'mdlapply:last') return can_any($user, ['settings', 'inventory.manage']) ? $new : null;
      /* بناء النماذج من الأجهزة الموزعة: إعداد الربط التلقائي، وآخر بناء للتراجع عنه */
      if ($key === 'mdlcfg' || $key === 'mdlbuild:last') return can_any($user, ['settings', 'inventory.manage']) ? $new : null;
      /* إظهار السندات للموظفين: يفتحه المشرف ويغلقه وحده */
      if ($key === 'vselfcfg') return is_sup($user) ? $new : null;
      if ($key === 'rcperm') return can_any($user, ['settings', 'users.manage']) ? $new : null;
      /* إعدادات الإجازات: العطل الرسمية والعطلة الأسبوعية والحد الأدنى للتغطية والأرصدة */
      if ($key === 'leavecfg') return can_any($user, ['settings', 'leaves.manage']) ? $new : null;
      /* سجل الخطوط المرفوعة: من يصمم الاستمارات أو بطاقات الدخول أو يدير الإعدادات */
      if ($key === 'vfonts') return can_any($user, ['settings', 'vouchers.design', 'forms.manage', 'cards.manage']) ? $new : null;
      if ($key === 'formfill') return can_any($user, ['settings', 'formfill.manage', 'forms.manage']) ? $new : null;
      if ($key === 'vtpl' || $key === 'vlay') return can_any($user, ['settings', 'vouchers.design']) ? $new : null;
      if ($key === 'vaultcfg') return can_any($user, ['settings', 'vault.manage']) ? $new : null;
      if ($key === 'seed:replies2') return can_any($user, ['replies.manage', 'users.manage']) ? $new : null;
      if (strpos($key, 'lock:') === 0 || strpos($key, 'sync:') === 0) return null;
      if (strpos($key, 'presence:') === 0) return $key === 'presence:' . $me ? $new : null;
      /* عدادات احتياطية (الأرقام الفعلية تُحجز من الخادم): لا تنقص ولا تُحذف. القيمة الأقل من المحفوظة تُحفظ بالمحفوظة بدل رفضها،
         فلا يُرفض بلاغ جديد لأن عداد الجهاز متأخر وأُرسل معه في الطلب نفسه */
      if (strpos($key, 'seq:') === 0) { if ($deleted) return null; return ['key' => $key, 'value' => max((int) (($old ?? [])['value'] ?? 0), (int) ($data['value'] ?? 0))]; }
      if (strpos($key, 'rr:') === 0) return !$deleted && can_any($user, ['tickets.create', 'tickets.work']) ? $new : null;
      if (strpos($key, 'chatstat:') === 0) { if ($deleted) return null; if (can_any($user, ['chat.answer', 'tickets.work'])) return $new; $c = doc_data('chats', substr($key, 9)); return $c && (string) ($c['userId'] ?? '') === $me ? $new : null; }
      if ($key === 'handover:phrases') return can_any($user, ['tickets.work', 'settings']) ? $new : null;
      if ($key === 'ann:templates') return can_any($user, ['announce.manage', 'users.manage', 'settings']) ? $new : null;
      if ($key === 'seed:printcat') return can_any($user, ['inventory.manage', 'settings']) ? $new : null;
      /* أيقونات أنواع الأجهزة (الحاسب صندوقاً مثلاً): لمن يدير المخزن */
      if ($key === 'devicons') return can_any($user, ['inventory.manage', 'settings']) ? $new : null;
      if ($key === 'seed:pwreset') return can_any($user, ['categories.manage', 'settings']) ? $new : null;
      if ($key === 'works:seed2') return can_any($user, ['works', 'worklog.all', 'settings']) ? $new : null;
      /* استيراد عهدة الإدارات من Excel: سجل الدفعات وذاكرة تصحيح المواقع والموديلات */
      if (strpos($key, 'cimp:') === 0) return can_any($user, ['custody.direct', 'settings']) ? $new : null;
      /* أقفال المهام الدورية المحلية (عند تعذر الحجز على الخادم): للفنيين ومن فوقهم */
      if (preg_match('/^(escalate|autoclose|loanalert|chatclose|chatpurge|backup|svcup|job)[:]/', $key)) return $role !== 'department' ? $new : null;
      return can($user, 'settings') ? $new : null;
    }

    /* ── البلاغات: الفني يعمل على كل البلاغات، والموظف على بلاغاته فقط ── */
    case 'tickets': {
      if (can_any($user, TICKET_STAFF)) return $deleted && !can_any($user, ['tickets.manage', 'settings']) ? null : $new;
      if ($deleted) return null;
      if (!$old) return can($user, 'tickets.create') && (string) ($data['requesterId'] ?? '') === $me ? $new : null;
      if ((string) ($old['requesterId'] ?? '') !== $me) return null;
      /* ملاحظة التسليم لا تصل جهاز مقدم البلاغ، فتُحفظ كما هي حين يكتب على بلاغه (لا تُمحى بنسخته التي تخلو منها) */
      $merged = keep_fields($data, $old, ['requesterId', 'number', 'createdAt', 'escalated', 'handover', 'followers']);
      $s0 = (string) ($old['status'] ?? 'new'); $s1 = (string) ($data['status'] ?? $s0);
      $a0 = (string) ($old['assigneeId'] ?? ''); $a1 = (string) ($data['assigneeId'] ?? '');
      /* الإسناد التلقائي بعد إنشاء البلاغ يجري على جهاز الموظف: يُقبل لفني مسؤول عن الفئة فقط */
      $auto = $a0 === '' && $s0 === 'new' && $a1 !== '' && valid_auto_assignee($a1, (string) ($old['categoryId'] ?? ''));
      if (!$auto) $merged = keep_fields($merged, $old, ['assigneeId']);
      /* «المشكلة لم تُحل» تعيد البلاغ إلى فنيه «قيد العمل» (كانت تُرفض بصمت فيبقى محلولاً)، ورده على بلاغ معلّق يعيده «قيد العمل» */
      $okStatus = $s1 === $s0 || in_array($s1, ['cancelled', 'closed'], true) || (in_array($s0, ['resolved', 'closed'], true) && in_array($s1, ['new', 'assigned', 'in_progress'], true)) || ($auto && $s1 === 'assigned') || ($s0 === 'waiting' && $s1 === 'in_progress');
      if (!$okStatus) $merged['status'] = $s0;
      return $merged;
    }
    case 'ticketEvents': case 'attachments': {
      /* الرد الظاهر على المستفيد بعد استلام البلاغ: لمن استلمه، أو مقدمه، أو المشرف ومسؤول البلاغات. الملاحظة الداخلية متاحة للفنيين */
      if ($store === 'ticketEvents' && !$deleted && (!$old || !empty($old['internal'])) && ($data['type'] ?? '') === 'comment' && empty($data['internal']) && can_any($user, TICKET_STAFF)
        && !can_any($user, ['tickets.manage', 'settings']) && ($user['role'] ?? '') !== 'supervisor') {
        $tk = doc_next('tickets', (string) ($data['ticketId'] ?? ''));
        if ($tk && (string) ($tk['requesterId'] ?? '') !== $me && (string) ($tk['assigneeId'] ?? '') !== $me) return null;
      }
      if (can_any($user, TICKET_STAFF)) return $new;
      $rec = $old ?: $data; $t = doc_data('tickets', (string) ($rec['ticketId'] ?? ''));
      if (!$t || (string) ($t['requesterId'] ?? '') !== $me) return null;
      if ($deleted) return (string) (($old ?? [])['userId'] ?? '') === $me ? $new : null;
      if ($old && (string) ($old['userId'] ?? '') !== $me) return null;
      $by = (string) ($data['userId'] ?? '');
      return $by === $me || ($by === '' && $store === 'ticketEvents' && ($data['type'] ?? '') === 'assigned') ? $new : null;
    }

    /* ── الاستفسارات ── */
    case 'chats': {
      if (can_any($user, ['chat.answer', 'tickets.work'])) return $new;
      $owner = (string) (($old ?: $data)['userId'] ?? '');
      if ($owner !== $me) return null;
      if ($deleted || !$old) return $new;
      return keep_fields($data, $old, ['userId', 'staffId']);
    }
    case 'chatMsgs': {
      if (can_any($user, ['chat.answer', 'tickets.work'])) return $new;
      $rec = $old ?: $data; $c = doc_data('chats', (string) ($rec['chatId'] ?? ''));
      if (!$c || (string) ($c['userId'] ?? '') !== $me) return null;
      if ($deleted || $old) return (string) (($old ?? [])['userId'] ?? '') === $me ? $new : null;
      return (string) ($data['userId'] ?? '') === $me && empty($data['staff']) ? $new : null;
    }

    /* سجل النشاط: إضافة فقط، وباسم صاحب الجلسة دائماً */
    case 'activity': {
      if ($deleted || $old) return null;
      /* سجل النشاط باسم صاحب الجلسة دائماً، وبشكل ثابت: لا حقول إضافية، ونص محدود، ووقت قريب من وقت الخادم،
         وعدد محدود في الطلب الواحد، فلا يُغرق السجل ولا تُكتب إدخالات بتاريخ ماضٍ */
      if (self_plain($user)) { $GLOBALS['ACT_N'] = ($GLOBALS['ACT_N'] ?? 0) + 1; if ($GLOBALS['ACT_N'] > 30) return null; }
      $act = (string) ($data['action'] ?? ''); $ent = (string) ($data['entity'] ?? '');
      if (!preg_match('/^[a-z_]{1,24}$/', $act) || !preg_match('/^[A-Za-z_]{0,30}$/', $ent)) return null;
      $at = (int) ($data['at'] ?? 0); $t = now_ms();
      return ['id' => (string) ($data['id'] ?? ''), 'at' => abs($t - $at) > 86400000 ? $t : $at, 'userId' => $me, 'action' => $act, 'entity' => $ent,
              'entityId' => cut((string) ($data['entityId'] ?? ''), 120), 'summary' => cut((string) ($data['summary'] ?? ''), 300)];
    }
    /* قاعدة المعرفة: الكتابة لصاحب الصلاحية، والقارئ يزيد عدادي المشاهدة والإفادة فقط */
    case 'kb': {
      if (can_any($user, ['kb.write', 'settings'])) return $new;
      if ($deleted || !$old) return null;
      $merged = $old;
      foreach (['views', 'helpful'] as $k) { $v0 = (int) ($old[$k] ?? 0); $v1 = (int) ($data[$k] ?? $v0); $merged[$k] = max($v0, min($v1, $v0 + 10)); }
      return $merged;
    }
    case 'templates': return can_any($user, ['settings', 'categories.manage', 'replies.manage', 'tickets.manage']) ? $new : null;
    case 'announcements': case 'services': return can_any($user, ['announce.manage', 'users.manage', 'settings']) ? $new : null;
    case 'backups': return can_any($user, ['backup.manage', 'settings']) ? $new : null;
    case 'brandIcons': return can_any($user, ['inventory.manage', 'settings']) ? $new : null;
    case 'worklog': case 'workFolders': case 'workItems': return can_any($user, ['worklog', 'worklog.all', 'works', 'settings']) ? $new : null;
    /* مقابض المجلدات محلية في كل جهاز ولا تُزامن */
    case 'handles': return null;
  }
  /* ── صيانة الأجهزة لمن يملك «maint.work» دون صلاحيات المخزن ──
     سجل الصيانة: يُنشأ بنمط «يبقى في عهدته» (keep) فلا يمس أرصدة العهد، ولا يُغيَّر منه ما يحدد الجهاز ومن أين جاء.
     الوحدة: تتغير حالتها فقط (إلى «تحت الصيانة» ثم إلى حالتها السابقة)، ولا يتغير مكانها ولا حائزها.
     ومستلم الجهاز المعيَّن يؤكد الاستلام فقط */
  if ($store === 'maintenance' && !can_any($user, INV_PERMS)) {
    if ($deleted) return null;
    if (can($user, 'maint.work')) {
      if (!$old) return !empty($data['keep']) && (string) ($data['openedBy'] ?? '') === $me ? $new : null;
      if (empty($old['keep'])) return null;
      return keep_fields($data, $old, ['id', 'keep', 'itemId', 'assetId', 'serial', 'tag', 'itemName', 'brand', 'model', 'fromDepartmentId', 'fromUnitId', 'fromHolder', 'fromHolderId', 'fromWarehouseId', 'prevStatus', 'openedAt', 'openedBy']);
    }
    if ($old && (string) ($old['receiverId'] ?? '') === $me && ($old['status'] ?? '') === 'sent' && ($data['status'] ?? '') === 'returned') {
      $t = now_ms(); return array_merge($old, ['status' => 'returned', 'receivedAt' => $t, 'receivedConfirm' => 1, 'updatedAt' => $t]);
    }
    return null;
  }
  if ($store === 'assets' && !can_any($user, INV_PERMS) && can($user, 'maint.work')) {
    if ($deleted || !$old) return null;
    $s0 = (string) ($old['status'] ?? ''); $s1 = (string) ($data['status'] ?? '');
    $back = ['issued', 'in_store', 'loaned'];
    /* الحالة نفسها مقبولة: الاستلام ثم التسليم دون اتصال يصلان الخادم تعديلاً واحداً يعيد الحالة كما كانت */
    $ok = $s1 === $s0 || ($s1 === 'maintenance' && in_array($s0, $back, true)) || ($s0 === 'maintenance' && in_array($s1, $back, true));
    if (!$ok) return null;
    return array_merge($old, ['status' => $s1, 'maintId' => $s1 === 'maintenance' ? (string) ($data['maintId'] ?? '') : '', 'updatedAt' => $data['updatedAt'] ?? now_ms()]);
  }
  /* ── المخزن والعهد ── */
  if (in_array($store, INV_STORES, true)) {
    if (can_any($user, INV_PERMS)) return $new;
    /* تنبيهات تأخر العهد تُرسل من أجهزة الفنيين: يُقبل منها ختم التنبيه فقط */
    if ($store === 'loans' && $old && !$deleted && can_any($user, TICKET_STAFF)) { $m = $old; foreach (['lateNotifiedAt', 'dueNotifiedAt'] as $k) if (isset($data[$k])) $m[$k] = $data[$k]; return $m; }
    return null;
  }
  /* الرفض هو الأصل لأي جدول لم يُذكر */
  return null;
}

function pw_len(string $s): int { return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s); }
/** سياسة كلمة المرور الشخصية (مطابقة للواجهة): 8 أحرف على الأقل، حروف وأرقام */
function pw_policy(string $pw): ?string {
  if (pw_len($pw) < 8 || !preg_match('/\d/u', $pw) || !preg_match('/[A-Za-z\x{0600}-\x{06FF}]/u', $pw)) return 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حروف وأرقام';
  return null;
}
function make_pass(string $pw): array {
  $salt = random_bytes(16);
  return ['algo' => 'pbkdf2-sha256', 'iter' => 100000, 'salt' => bin2hex($salt), 'hash' => bin2hex(hash_pbkdf2('sha256', $pw, $salt, 100000, 32, true))];
}
function is_sys_account(array $u, string $id): bool { return !empty($u['system']) || strpos($id, 'u_sys_') === 0; }
/** أملاح كلمات المرور التي تُشحن بها الحسابات الأساسية الخمسة مع النظام. بقاء الملح نفسه يعني أن كلمة المرور لم تُغيَّر منذ التثبيت،
    وهي معروفة لكل من لديه نسخة من النظام، فيُنبَّه المشرف لتغييرها (تنبيه لا إلزام) */
const SYS_DEFAULT_SALTS = ['34aca585a45a53d9522e42f679693345', '96ecb08391e2f66d7fea6b86fab8b54e', 'd0ae0c80d641d0dbebe5b0190c5ed7c0', '830dddedee9c0a66e8146bf70be94b5d', '172b5eb58683d820c4c00de251c88b68'];
function sys_default_users(): array {
  $out = [];
  try {
    foreach (db()->query("SELECT doc_id, data FROM docs WHERE store = 'users' AND deleted = 0 AND doc_id LIKE 'u\\_sys\\_%'")->fetchAll() as $r) {
      $d = json_decode((string) $r['data'], true);
      if (!is_array($d) || (int) ($d['active'] ?? 1) === 0) continue;
      if (in_array((string) (($d['pass'] ?? [])['salt'] ?? ''), SYS_DEFAULT_SALTS, true)) $out[] = (string) ($d['username'] ?? $r['doc_id']);
    }
  } catch (Throwable $e) { /* غير حرج */ }
  return $out;
}
function verify_password(string $password, $pass): bool {
  if (!is_array($pass)) return false;
  $algo = $pass['algo'] ?? '';
  if ($algo === 'pbkdf2-sha256') {
    $salt = @hex2bin((string) ($pass['salt'] ?? ''));
    if ($salt === false) return false;
    $calc = bin2hex(hash_pbkdf2('sha256', $password, $salt, (int) ($pass['iter'] ?? 1000), 32, true));
    return hash_equals((string) ($pass['hash'] ?? ''), $calc);
  }
  if ($algo === 'legacy') {
    $kind = $pass['kind'] ?? 'plain';
    $value = (string) ($pass['value'] ?? '');
    if ($kind === 'plain') return hash_equals($value, $password);
    if ($kind === 'sha256') return hash_equals(strtolower($value), hash('sha256', $password));
  }
  return false;
}

setup();
/* ── سطر الأوامر: النسخة الاحتياطية دون متصفح (مُجدوِل مهام ويندوز أو cron) ──
   php api.php backup        يفحص جدولة «مركز النسخ» وينشئ النسخة إن حان موعدها أو فات
   php api.php backup --now  نسخة فورية
   لا يعمل هذا الفرع إلا من سطر الأوامر، فلا يمكن استدعاؤه من المتصفح */
if (PHP_SAPI === 'cli') {
  $argv = $_SERVER['argv'] ?? [];
  if (($argv[1] ?? '') === 'backup') {
    try {
      if (in_array('--now', $argv, true)) { bk_save_state(['cliAt' => now_ms()]); $r = bk_run('نسخة يدوية من سطر الأوامر', '', 'سطر الأوامر', 'cli'); }
      else $r = bk_maybe_run('cli', false);
      fwrite(STDOUT, $r ? "OK {$r['name']} ({$r['size']} bytes, {$r['rows']} rows)\n" : "SKIP: not due yet\n");
      exit(0);
    } catch (Throwable $e) { bk_save_state(['lastError' => $e->getMessage(), 'errorAt' => now_ms()]); fwrite(STDERR, 'ERROR: ' . $e->getMessage() . "\n"); exit(1); }
  }
  fwrite(STDERR, "usage: php api.php backup [--now]\n");
  exit(2);
}
$action = (string) ($_GET['a'] ?? $_GET['action'] ?? 'ping');

/* ══ النسخ الاحتياطي على الخادم ══
   مجلد على جهاز الخادم يختاره المشرف من الواجهة، والنسخة المجدولة تُحفظ فيه دون متصفح مفتوح ودون نقرة.
   كان الحفظ التلقائي يعتمد على اختيار مجلد من المتصفح: غير متاح على http، ويفقد إذنه بعد إعادة تحميل الصفحة (يحتاج نقرة)،
   فلا تُحفظ النسخة المجدولة أبداً ويصل بدلها إشعار. الحالة (المجلد وآخر نسخة) في ملف داخل مجلد المرفقات (خارج الموقع) */
function bk_base(): string { global $CONFIG; return rtrim((string) ($CONFIG['files_dir'] ?? ''), '/\\'); }
function bk_state(): array { $f = bk_base() . DIRECTORY_SEPARATOR . 'backup-state.json'; $s = is_file($f) ? json_decode((string) @file_get_contents($f), true) : null; return is_array($s) ? $s : []; }
function bk_save_state(array $patch): array { $s = array_replace(bk_state(), $patch); @mkdir(bk_base(), 0775, true); @file_put_contents(bk_base() . DIRECTORY_SEPARATOR . 'backup-state.json', json_encode($s, JSON_UNESCAPED_UNICODE)); return $s; }
function bk_default_dir(): string { return dirname(bk_base()) . DIRECTORY_SEPARATOR . 'sqapa_backups'; }
function bk_dir(): string { return (string) (bk_state()['dir'] ?? '') ?: bk_default_dir(); }
function bk_norm(string $p): string { $p = rtrim(str_replace('\\', '/', $p), '/'); return DIRECTORY_SEPARATOR === '\\' ? strtolower($p) : $p; }
function bk_tz(): void { global $CONFIG; @date_default_timezone_set((string) ($CONFIG['timezone'] ?? '') ?: 'Asia/Muscat'); }
/** مجلد صالح: مسار كامل، خارج مجلد الموقع (النسخة فيها بيانات الحسابات فلا يجوز أن تُنزَّل من المتصفح)، ويُكتب فيه. يعيد سبب الرفض أو '' */
function bk_check_dir(string $dir): string {
  if ($dir === '') return 'اكتب مسار المجلد';
  if (!preg_match('~^([A-Za-z]:[\\\\/]|/|\\\\\\\\)~', $dir)) return 'اكتب مساراً كاملاً على جهاز الخادم، مثل D:\\IT-Backups';
  if (strpos($dir, '..') !== false) return 'المسار لا يقبل «..»';
  if (!is_dir($dir) && !@mkdir($dir, 0775, true)) return 'تعذّر إنشاء المجلد: تأكد من المسار ومن أن الخادم يملك صلاحية الكتابة فيه';
  $real = realpath($dir) ?: $dir;
  foreach (array_filter([(string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), dirname(__DIR__)]) as $root) {
    $r = realpath($root) ?: $root;
    if (strpos(bk_norm($real) . '/', bk_norm($r) . '/') === 0) return 'المجلد داخل مجلد الموقع، فتصبح النسخ قابلة للتنزيل من المتصفح. اختر مجلداً خارجه (مثل D:\\IT-Backups)';
  }
  $t = $real . DIRECTORY_SEPARATOR . '.write-test';
  if (@file_put_contents($t, 'ok') === false) return 'لا يمكن الكتابة في هذا المجلد';
  @unlink($t);
  return '';
}
function bk_files(string $dir): array {
  $out = [];
  foreach ((array) @glob($dir . DIRECTORY_SEPARATOR . 'sqapa-*.json.gz') as $f) $out[] = ['name' => basename($f), 'size' => (int) @filesize($f), 'at' => (int) @filemtime($f) * 1000];
  usort($out, fn($a, $b) => $b['at'] <=> $a['at']);
  return $out;
}
function bk_plan(): array { $s = doc_data('meta', 'settings'); $p = is_array($s) ? (($s['value'] ?? [])['backupPlan'] ?? []) : []; return is_array($p) ? $p : []; }
/** نسخة كاملة: كل السجلات بصيغة ملف النسخة في الواجهة (فتُسترد من مركز النسخ)، ومرآة للمرفقات بجانبها، وحذف الأقدم من العدد المحدد */
function bk_run(string $note, string $by = '', string $byName = '', string $via = 'web'): array {
  bk_tz();
  $dir = bk_dir(); $err = bk_check_dir($dir); if ($err !== '') throw new RuntimeException($err);
  $lock = @fopen(bk_base() . DIRECTORY_SEPARATOR . 'backup.lock', 'c');
  if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) throw new RuntimeException('نسخة أخرى قيد الإنشاء الآن');
  try {
    $real = realpath($dir) ?: $dir; $name = 'sqapa-' . date('Y-m-d_Hi') . '.json.gz'; $path = $real . DIRECTORY_SEPARATOR . $name;
    $gz = gzopen($path . '.part', 'wb6'); if (!$gz) throw new RuntimeException('تعذّر إنشاء ملف النسخة');
    $pdo = db(); $pdo->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY, false);
    $counts = []; $cur = null; $rows = 0;
    gzwrite($gz, '{"data":{');
    $st = $pdo->query("SELECT store, data FROM docs WHERE deleted = 0 AND store <> 'sessions' ORDER BY store, doc_id");
    while ($r = $st->fetch()) {
      if ($r['store'] !== $cur) { gzwrite($gz, ($cur === null ? '' : '],') . json_encode((string) $r['store']) . ':['); $cur = (string) $r['store']; $counts[$cur] = 0; }
      else gzwrite($gz, ',');
      gzwrite($gz, (string) $r['data']); $counts[$cur]++; $rows++;
    }
    $st->closeCursor(); $pdo->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY, true);
    if ($cur !== null) gzwrite($gz, ']');
    $meta = ['app' => 'sqapa-it', 'version' => 1, 'at' => now_ms(), 'by' => $by, 'byName' => $byName, 'scope' => 'full', 'from' => 0, 'to' => now_ms(), 'note' => $note, 'server' => 1, 'counts' => $counts, 'rows' => $rows];
    gzwrite($gz, '},"meta":' . json_encode($meta, JSON_UNESCAPED_UNICODE) . '}');
    gzclose($gz);
    if (!@rename($path . '.part', $path)) throw new RuntimeException('تعذّر حفظ ملف النسخة');
    /* المرفقات لا تتغير بعد رفعها: مرآة واحدة تُضاف إليها الجديدة فقط */
    $copied = 0; $src = bk_base(); $mirror = $real . DIRECTORY_SEPARATOR . 'files';
    if (is_dir($src)) { @mkdir($mirror, 0775, true); foreach ((array) @glob($src . DIRECTORY_SEPARATOR . '*.bin') as $f) { $t = $mirror . DIRECTORY_SEPARATOR . basename($f); if (!is_file($t) || filesize($t) !== filesize($f)) { if (@copy($f, $t)) $copied++; } } }
    $keep = max(1, (int) (bk_plan()['keep'] ?? 8));
    foreach (array_slice(bk_files($real), $keep) as $old) @unlink($real . DIRECTORY_SEPARATOR . $old['name']);
    $size = (int) filesize($path);
    bk_save_state(['lastAt' => now_ms(), 'lastName' => $name, 'lastSize' => $size, 'lastRows' => $rows, 'lastError' => '', 'lastBy' => $byName ?: 'تلقائي', 'lastVia' => $via]);
    return ['name' => $name, 'size' => $size, 'rows' => $rows, 'files' => $copied];
  } finally { flock($lock, LOCK_UN); fclose($lock); }
}
/** النسخة المجدولة.
    كانت تُنشأ فقط إن كان أحد متصلاً بالنظام بعد الساعة المحددة (22 افتراضياً) في اليوم نفسه؛ وفي بيئة عمل لا يفتح فيها أحد
    النظام ليلاً لا تُنشأ أبداً. الآن: موعد فات يُلحق عند أول فرصة (أول اتصال صباحاً، أو تشغيل مهمة ويندوز المجدولة)،
    ومهمة ويندوز (أو cron) تشغّل «php api.php backup» كل ساعة فتعمل النسخة دون متصفح ودون أن يدخل أحد */
function bk_gap(array $p): int { $e = (string) ($p['every'] ?? 'weekly'); return $e === 'daily' ? 86400000 : ($e === 'monthly' ? 30 * 86400000 : 7 * 86400000); }
/** آخر موعد مجدول حلّ (الساعة المحددة اليوم إن مرّت، وإلا أمس) بالمللي ثانية */
function bk_slot(array $p, ?int $t = null): int {
  bk_tz(); $t = $t ?? time(); $h = max(0, min(23, (int) ($p['hour'] ?? 22)));
  $slot = mktime($h, 0, 0, (int) date('n', $t), (int) date('j', $t), (int) date('Y', $t));
  if ($slot > $t) $slot = mktime($h, 0, 0, (int) date('n', $t - 86400), (int) date('j', $t - 86400), (int) date('Y', $t - 86400));
  return $slot * 1000;
}
function bk_due(array $p, int $last): bool {
  if (empty($p['on'])) return false;
  if ($last && now_ms() - $last < bk_gap($p) - 2 * 3600000) return false;
  return !$last || $last < bk_slot($p);
}
/** موعد النسخة التالية للعرض: أول موعد مجدول بعد انقضاء المدة منذ آخر نسخة */
function bk_next(array $p, int $last): int {
  if (empty($p['on'])) return 0;
  bk_tz(); $base = (int) (($last ? $last + bk_gap($p) - 2 * 3600000 : now_ms()) / 1000); $h = max(0, min(23, (int) ($p['hour'] ?? 22)));
  $slot = mktime($h, 0, 0, (int) date('n', $base), (int) date('j', $base), (int) date('Y', $base));
  if ($slot < $base) $slot = mktime($h, 0, 0, (int) date('n', $base + 86400), (int) date('j', $base + 86400), (int) date('Y', $base + 86400));
  return $slot * 1000;
}
/** يفحص الجدولة وينشئ النسخة إن حان موعدها أو فات. $throttle: مرة في الدقيقة على الأكثر مع النبضات */
function bk_maybe_run(string $via = 'web', bool $throttle = true): ?array {
  $mark = bk_base() . DIRECTORY_SEPARATOR . 'backup-check';
  if ($throttle && is_file($mark) && time() - (int) @filemtime($mark) < 60) return null;
  @touch($mark);
  if ($via === 'cli') bk_save_state(['cliAt' => now_ms()]);
  $p = bk_plan();
  if (!bk_due($p, (int) (bk_state()['lastAt'] ?? 0))) return null;
  try { return bk_run('نسخة تلقائية مجدولة', '', '', $via); } catch (Throwable $e) { bk_save_state(['lastError' => $e->getMessage(), 'errorAt' => now_ms()]); throw $e; }
}
/** أمر مُجدوِل مهام ويندوز (أو cron) الذي يشغّل النسخة كل ساعة دون متصفح؛ والنظام يقرر بنفسه هل حان الموعد */
function bk_cli_info(): array {
  $win = DIRECTORY_SEPARATOR === '\\';
  $cands = array_filter([PHP_BINARY && preg_match('~php[^/\\\\]*$~i', basename(PHP_BINARY)) ? PHP_BINARY : '', php_ini_loaded_file() ? dirname((string) php_ini_loaded_file()) . DIRECTORY_SEPARATOR . ($win ? 'php.exe' : 'php') : '', PHP_BINDIR . DIRECTORY_SEPARATOR . ($win ? 'php.exe' : 'php')]);
  $php = $win ? 'C:\\xampp\\php\\php.exe' : 'php';
  foreach ($cands as $c) if (@is_file($c)) { $php = $c; break; }
  $script = __FILE__;
  return ['php' => $php, 'script' => $script, 'win' => $win,
    'task' => 'schtasks /Create /F /SC HOURLY /MO 1 /RU SYSTEM /TN "SQAPA-IT-Backup" /TR "\\"' . $php . '\\" \\"' . $script . '\\" backup"',
    'run' => 'schtasks /Run /TN "SQAPA-IT-Backup"',
    'cron' => '0 * * * * ' . $php . ' ' . $script . ' backup',
    'manual' => '"' . $php . '" "' . $script . '" backup --now'];
}
function can_backup(array $u): bool { return is_sup($u) || can_any($u, ['backup.manage', 'users.manage']); }

switch ($action) {

case 'ping': {
  /* كان يعدّ أربعة جداول كاملة مع كل فتح للصفحة؛ الواجهة تحتاج فقط: هل يوجد مستخدمون؟ */
  $empty = server_empty();
  out(['ok' => true, 'server' => 'sqapa-sync', 'version' => 5, 'rev' => current_rev(), 'time' => now_ms(), 'empty' => $empty] + ($empty ? ['setup' => setup_allowed()] : []));
}

case 'login': {
  $b = body();
  $username = trim((string) ($b['username'] ?? ''));
  $password = (string) ($b['password'] ?? '');
  if ($username === '' || $password === '') fail('أدخل اسم المستخدم وكلمة المرور');
  /* لا قفل للحسابات أبداً. بدلاً منه: زمن ثابت لكل محاولة خاطئة يبطئ التخمين، وتجزئة وهمية للاسم غير الموجود
     حتى لا يُعرف من زمن الرد هل الاسم موجود أم لا. ومع وجود نسخ مكررة قديمة بالاسم نفسه يُعتمد الحساب الذي تطابق كلمة مروره */
  $cands = find_users_by_username($username);
  $found = null;
  foreach ($cands as $c) if (verify_password($password, $c[1]['pass'] ?? null)) { $found = $c; break; }
  if (!$found) { if (!$cands) verify_password($password, DUMMY_PASS); usleep(300000); fail('اسم المستخدم أو كلمة المرور غير صحيحة', 401); }
  [$uid, $user] = $found;
  /* حالة الإيقاف تُذكر لمن يعرف كلمة المرور فقط */
  if (($user['active'] ?? 1) == 0) fail('الحساب موقوف، راجع مشرف النظام', 403);
  /* ترقية كلمة المرور المحفوظة نصاً أو بتجزئة ضعيفة إلى PBKDF2 بـ100 ألف تكرار.
     ومن يدخل برقمه العسكري يُلزم بتغييرها فقط إن فعّل المشرف سياسة الإلزام */
  $pw0 = is_array($user['pass'] ?? null) ? $user['pass'] : [];
  $weak = ($pw0['algo'] ?? '') !== 'pbkdf2-sha256' || (int) ($pw0['iter'] ?? 0) < 100000;
  $mil = trim((string) ($user['militaryNo'] ?? ''));
  $byMil = pw_force() && $mil !== '' && hash_equals($mil, $password) && empty($user['mustChangePassword']) && !is_sys_account($user, $uid);
  /* وقت آخر دخول يسجّله الخادم (مرة كل 6 ساعات على الأكثر حتى لا يحرّك المزامنة مع كل دخول)،
     فلا يحتاج المتصفح لكتابته؛ وحساب شاشة العرض للقراءة فقط كان يُرفض طلبه */
  $stale = now_ms() - (int) ($user['lastLoginAt'] ?? 0) >= 6 * 3600 * 1000;
  if ($weak || $byMil || $stale) {
    if ($weak) $user['pass'] = make_pass($password);
    if ($byMil) $user['mustChangePassword'] = 1;
    if ($stale) $user['lastLoginAt'] = now_ms();
    $rev = bump_rev();
    db()->prepare("UPDATE docs SET rev = ?, updated_at = ?, data = ? WHERE store = 'users' AND doc_id = ?")->execute([$rev, now_ms(), json_encode($user, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE), $uid]);
  }
  $hours = (int) setting('sessionHours', 12);
  $token = bin2hex(random_bytes(32));
  $ins = db()->prepare("INSERT INTO sessions (token, user_id, created, expires, agent) VALUES (?, ?, ?, ?, ?)");
  $ins->execute([tok_hash($token), $uid, now_ms(), now_ms() + max(1, $hours) * 3600 * 1000, cut((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 180)]);
  db()->prepare("DELETE FROM sessions WHERE expires < ?")->execute([now_ms()]);
  $user['id'] = $uid;
  out(['token' => $token, 'user' => strip_user($user), 'rev' => current_rev()] + (is_sup($user) ? ['sysDefault' => sys_default_users()] : []));
}

/* تغيير كلمة المرور يُحفظ على الخادم فوراً (لا ينتظر المزامنة)، بعد التحقق من الحالية على الخادم نفسه،
   وتنتهي جلسات الحساب الأخرى فلا يبقى دخول بكلمة المرور القديمة على أي جهاز */
case 'passwd': {
  $user = session_user();
  $b = body();
  $tid = (string) ($b['userId'] ?? '');
  if ($tid === '') $tid = (string) $user['id'];
  $doc = doc_get('users', $tid);
  if (!$doc || (int) $doc['deleted']) fail('الحساب غير موجود', 404);
  $target = json_decode((string) $doc['data'], true) ?: [];
  $self = $tid === (string) $user['id'];
  $next = (string) ($b['next'] ?? '');
  if ($self) {
    /* عند الإلزام بالتغيير (كلمة عُيّنت «مؤقتة»، أو علامة قديمة وسياسة الإلزام مفعّلة) تكفي الجلسة التي فُتحت بها للتو؛
       وفي غير ذلك تُطلب كلمة المرور الحالية دائماً */
    $forced = !empty($target['pwTemp']) || (pw_force() && !empty($target['mustChangePassword']));
    if (!$forced && !verify_password((string) ($b['current'] ?? ''), $target['pass'] ?? null)) fail('كلمة المرور الحالية غير صحيحة', 403);
    if (($e = pw_policy($next)) !== null) fail($e);
    if (verify_password($next, $target['pass'] ?? null)) fail('اختر كلمة مرور مختلفة عن الحالية');
    $must = 0;
  } else {
    $target['id'] = $tid;
    if (is_sys_account($target, $tid) && !is_sup($user)) fail('كلمة مرور الحسابات الأساسية ثابتة، ويغيّرها المشرف فقط', 403);
    if (!can_set_password($user, $target)) fail('لا تملك صلاحية تغيير كلمة مرور هذا الحساب', 403);
    $next = trim($next);
    if (pw_len($next) < 6) fail('كلمة المرور 6 أحرف على الأقل');
    /* «مؤقتة» أو «ثابتة» يختارها من يعيّن الكلمة صراحة، فتسري ولو كانت سياسة الإلزام العامة موقوفة */
    $must = !is_sys_account($target, $tid) && !empty($b['mustChange']) ? 1 : 0;
  }
  $t = now_ms();
  $target['pass'] = make_pass($next); $target['mustChangePassword'] = $must; $target['updatedAt'] = $t; $target['passChangedAt'] = $t;
  if ($must) $target['pwTemp'] = 1; else unset($target['pwTemp']);
  $pdo = db(); $pdo->beginTransaction();
  try {
    $rev = bump_rev();
    $pdo->prepare("UPDATE docs SET rev = ?, updated_at = ?, data = ? WHERE store = 'users' AND doc_id = ?")->execute([$rev, $t, json_encode($target, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE), $tid]);
    if ($self) $pdo->prepare("DELETE FROM sessions WHERE user_id = ? AND token <> ?")->execute([$tid, tok_hash(token_of())]);
    else $pdo->prepare("DELETE FROM sessions WHERE user_id = ?")->execute([$tid]);
    $pdo->commit();
  } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
  out(['ok' => true, 'rev' => $rev, 'user' => strip_user($target)]);
}

/* تعيين كلمات مرور لمجموعة حسابات في طلب واحد (التغيير الجماعي): صلاحية المُنفِّذ تُفحص لكل حساب على حدة،
   والدفعة كلها في معاملة واحدة برقم تغيير واحد. التجزئة بـ10 آلاف تكرار لأنها كلمة مؤقتة، وتُرقّى إلى 100 ألف عند أول دخول.
   (طلب لكل حساب كان يأخذ دقائق مع 1000 حساب: تجزئة 100 ألف تكرار وسجل وإشعار لكل واحد) */
case 'passwd_bulk': {
  $user = session_user();
  $b = body();
  $items = is_array($b['items'] ?? null) ? $b['items'] : [];
  if (!$items) fail('لم تُحدد الحسابات');
  if (count($items) > 300) fail('الدفعة كبيرة جداً، أرسلها على دفعات');
  $mustReq = !empty($b['mustChange']);
  $pdo = db(); $t = now_ms(); $done = []; $denied = [];
  $pdo->beginTransaction();
  try {
    $rev = bump_rev();
    $sel = $pdo->prepare("SELECT data FROM docs WHERE store = 'users' AND doc_id = ? AND deleted = 0 FOR UPDATE");
    $upd = $pdo->prepare("UPDATE docs SET rev = ?, updated_at = ?, data = ? WHERE store = 'users' AND doc_id = ?");
    $kill = $pdo->prepare("DELETE FROM sessions WHERE user_id = ?");
    foreach ($items as $it) {
      $tid = is_array($it) ? (string) ($it['userId'] ?? '') : ''; $next = is_array($it) ? trim((string) ($it['next'] ?? '')) : '';
      if ($tid === '' || $tid === (string) $user['id']) { $denied[] = $tid; continue; }
      $sel->execute([$tid]); $raw = $sel->fetchColumn();
      $target = $raw !== false ? (json_decode((string) $raw, true) ?: []) : null;
      if (!$target) { $denied[] = $tid; continue; }
      $target['id'] = $tid;
      if ((is_sys_account($target, $tid) && !is_sup($user)) || !can_set_password($user, $target) || pw_len($next) < 6) { $denied[] = $tid; continue; }
      $salt = random_bytes(16);
      $target['pass'] = ['algo' => 'pbkdf2-sha256', 'iter' => 10000, 'salt' => bin2hex($salt), 'hash' => bin2hex(hash_pbkdf2('sha256', $next, $salt, 10000, 32, true))];
      $target['mustChangePassword'] = $mustReq && !is_sys_account($target, $tid) ? 1 : 0; $target['updatedAt'] = $t; $target['passChangedAt'] = $t;
      if ($target['mustChangePassword']) $target['pwTemp'] = 1; else unset($target['pwTemp']);
      $upd->execute([$rev, $t, json_encode($target, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE), $tid]);
      $kill->execute([$tid]);
      $done[] = $tid;
    }
    if ($done) $pdo->commit(); else $pdo->rollBack();
  } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
  out(['ok' => true, 'rev' => current_rev(), 'done' => $done, 'denied' => $denied]);
}

case 'me': {
  $user = session_user();
  out(['user' => strip_user($user), 'rev' => current_rev()] + (is_sup($user) ? ['sysDefault' => sys_default_users()] : []));
}

case 'logout': {
  $token = token_of();
  if ($token !== '') db()->prepare("DELETE FROM sessions WHERE token IN (?, ?)")->execute([tok_hash($token), tok_raw_ok($token) ? $token : tok_hash($token)]);
  out(['ok' => true]);
}

/* الملاحظات الظاهرة للمستخدم الآن ومجموعاتها، كاملة وبغض النظر عن رقم التغيير: السحب العادي لا يعيد ملاحظة لم تتغير،
   فمن أُضيف إلى مجموعة أو مُنح الوصول لا تصله الملاحظات القديمة. يطلبها الجهاز عند الدخول وحين يتغير وصوله أو تتغير المجموعات */
case 'notes_sync': {
  $user = session_user();
  if (!can($user, 'vault.read')) out(['docs' => [], 'head' => current_rev()]);
  $docs = [];
  $me = (string) ($user['id'] ?? ''); $mine = []; $reads = [];
  foreach (db()->query("SELECT store, doc_id, rev, data FROM docs WHERE store IN ('vault', 'noteGroups', 'noteReads') AND deleted = 0")->fetchAll() as $r) {
    $d = json_decode((string) $r['data'], true); if (!is_array($d)) continue;
    if ($r['store'] === 'noteReads') { $reads[] = [$r, $d]; continue; }
    if ($r['store'] === 'vault') { if (!note_visible($d, $user)) continue; if ((string) ($d['createdBy'] ?? '') === $me) $mine[$r['doc_id']] = 1; }
    $docs[] = ['store' => $r['store'], 'id' => $r['doc_id'], 'rev' => (int) $r['rev'], 'data' => $d];
  }
  foreach ($reads as [$r, $d]) if ((string) ($d['userId'] ?? '') === $me || isset($mine[(string) ($d['noteId'] ?? '')])) $docs[] = ['store' => 'noteReads', 'id' => $r['doc_id'], 'rev' => (int) $r['rev'], 'data' => $d];
  out(['docs' => $docs, 'head' => current_rev()]);
}

/* قسم الإرسال إلى الصيانة كاملاً لمن مُنح الوصول للتو: السحب العادي لا يعيد ما فات قبل المنح */
case 'mt_sync': {
  $user = session_user();
  if (!can_any($user, ['mtrack.read', 'mtrack.manage'])) out(['docs' => [], 'head' => current_rev()]);
  $docs = [];
  foreach (db()->query("SELECT doc_id, rev, data FROM docs WHERE store = 'mtrack' AND deleted = 0")->fetchAll() as $r) {
    $d = json_decode((string) $r['data'], true); if (is_array($d)) $docs[] = ['store' => 'mtrack', 'id' => $r['doc_id'], 'rev' => (int) $r['rev'], 'data' => $d];
  }
  out(['docs' => $docs, 'head' => current_rev()]);
}

case 'pull': {
  $user = session_user();
  $since = (int) ($_GET['since'] ?? (body()['since'] ?? 0));
  $limit = min(3000, max(50, (int) ($_GET['limit'] ?? 1500)));
  /* قائمة المتواجدين ترافق السحب (جدول صغير مستقل) بدل أن تكون سجلات متزامنة */
  $extra = !empty($_GET['pres']) ? ['presence' => presence_list($user)] : [];
  /* لا جديد منذ آخر سحب: رد فوري دون استعلام (أغلب طلبات الأجهزة الدورية) */
  $head = current_rev();
  if ($since >= $head) out(['rev' => $since, 'head' => $head, 'docs' => [], 'more' => false, 'scope' => sync_scope($user)] + $extra);
  $scope = sync_scope($user); $self = is_self_scope($scope); $full = $self ? pull_full($user) : [];
  [$cond, $args] = $self ? self_sql($user, $full) : ['', []];
  $fetch = function (string $where, array $params, string $limit = '') use (&$cond, &$args) {
    try { $st = db()->prepare("SELECT store, doc_id, rev, deleted, data FROM docs WHERE $where$cond ORDER BY rev ASC$limit"); $st->execute(array_merge($params, $args)); }
    catch (Throwable $e) { /* MySQL قديم بلا دوال JSON: التصفية في PHP وحدها */ $cond = ''; $args = []; $st = db()->prepare("SELECT store, doc_id, rev, deleted, data FROM docs WHERE $where ORDER BY rev ASC$limit"); $st->execute($params); }
    return $st->fetchAll();
  };
  $rows = $fetch('rev > ?', [$since], ' LIMIT ' . ($limit + 1));
  $more = count($rows) > $limit;
  if ($more) {
    /* كل سجلات الدفعة الواحدة تحمل رقم التغيير نفسه: لا تُقطع الصفحة في منتصف رقم، وإلا ضاع باقيه في السحب التالي (rev > آخر رقم) */
    $last = (int) $rows[$limit]['rev'];
    $rows = array_values(array_filter(array_slice($rows, 0, $limit), fn($r) => (int) $r['rev'] !== $last));
    if (!$rows) $rows = $fetch('rev = ?', [$last]);
  }
  $docs = [];
  $max = $since;
  foreach ($rows as $i => $row) { $d0 = json_decode($row['data'], true); $rows[$i]['_d'] = $d0; $rows[$i]['_d0'] = $d0; $rows[$i]['_raw'] = $row['data']; unset($rows[$i]['data']); $max = max($max, (int) $row['rev']); }
  /* رقم التقدم يشمل الصفوف المحجوبة عن هذا المستخدم، وإلا أعاد طلبها في كل سحب.
     بلا صفحات أخرى فقد فُحص كل ما حتى head (العداد والسجلات يُحفظان في معاملة واحدة) */
  if (!$more) $max = max($max, $head);
  /* الملاحظات الخاصة لكاتبها وحده في النطاقين: كان الحساب الإداري (نطاق الموظف) الممنوح «الاطلاع» يستلم جدول الملاحظات كاملاً بلا تصفية،
     فتصل جهازَه ملاحظات غيره الخاصة */
  if ($self) $rows = leave_rows(mtrack_rows(vault_rows(visible_rows($rows, $user, $full), $user), $user), $user);
  else $rows = leave_rows(mtrack_rows(vault_rows(survey_private_rows(staff_rows($rows, $user), $user), $user), $user), $user);
  $raws = []; $salt = bin2hex(random_bytes(4));
  foreach ($rows as $row) {
    $data = $row['_d'];
    if ($self && empty($full['tickets']) && $row['store'] === 'tickets' && is_array($data)) unset($data['handover']);
    if ($row['store'] === 'users' && is_array($data)) $data = ($self || ($user['role'] ?? '') === 'monitor') && $row['doc_id'] !== (string) $user['id'] ? strip_user_public($data) : strip_user($data);
    /* السجل الذي لم تغيّره التصفية يُرسل بنصه المحفوظ، فتبقى {} كائناً و[] قائمة كما حفظها المتصفح */
    if (!(int) $row['deleted'] && is_array($row['_d0'] ?? null) && is_string($row['_raw'] ?? null) && $data === $row['_d0']) { $tok = '__SQRAW_' . count($raws) . '_' . $salt . '__'; $raws['"' . $tok . '"'] = $row['_raw']; $data = $tok; }
    $docs[] = ['store' => $row['store'], 'id' => $row['doc_id'], 'rev' => (int) $row['rev'], 'deleted' => (int) $row['deleted'], 'data' => $data];
  }
  $json = json_encode(['rev' => $max, 'head' => $head, 'docs' => $docs, 'more' => $more, 'scope' => $scope] + $extra, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
  if ($json === false) fail('تعذر تجهيز البيانات للمزامنة', 500);
  http_response_code(200); echo $raws ? strtr($json, $raws) : $json; exit;
}

case 'beat': {
  $user = session_user();
  $b = body();
  $uid = (string) $user['id'];
  if (!empty($b['leave'])) {
    db()->prepare("DELETE FROM presence WHERE user_id = ?")->execute([$uid]);
    out(['ok' => true]);
  }
  $v = is_array($b['value'] ?? null) ? $b['value'] : [];
  $t = now_ms();
  $val = [
    'userId' => $uid, 'role' => (string) ($user['role'] ?? ''), 'at' => $t,
    'since' => (int) ($v['since'] ?? $t), 'act' => min($t, (int) ($v['act'] ?? $t)), 'page' => cut((string) ($v['page'] ?? ''), 120),
  ];
  db()->prepare("REPLACE INTO presence (user_id, at, role, data) VALUES (?, ?, ?, ?)")->execute([$uid, $t, (string) ($user['role'] ?? ''), json_encode($val, JSON_UNESCAPED_UNICODE)]);
  if (mt_rand(1, 50) === 1) db()->prepare("DELETE FROM presence WHERE at < ?")->execute([$t - PRESENCE_TTL]);
  $list = presence_list($user);
  try { bk_maybe_run('web'); } catch (Throwable $e) { /* لا يُفسد النبضة */ }
  try { notes_maintain(); } catch (Throwable $e) { /* لا يُفسد النبضة */ }
  out(['ok' => true, 'presence' => $list]);
}

/* النسخ على الخادم: الحالة والمجلد والنسخ الموجودة */
case 'backup_srv': {
  $user = session_user(); if (!can_backup($user)) fail('للمشرف ومن يملك صلاحية البيانات', 403);
  bk_tz(); $dir = bk_dir(); $err = bk_check_dir($dir); $s = bk_state();
  $p = bk_plan();
  out(['dir' => $dir, 'default' => bk_default_dir(), 'custom' => !empty($s['dir']), 'error' => $err, 'state' => $s, 'files' => $err === '' ? array_slice(bk_files(realpath($dir) ?: $dir), 0, 30) : [], 'serverTime' => date('Y-m-d H:i'), 'canSet' => is_sup($user), 'nextAt' => bk_next($p, (int) ($s['lastAt'] ?? 0)), 'due' => bk_due($p, (int) ($s['lastAt'] ?? 0)), 'cli' => is_sup($user) ? bk_cli_info() : null]);
}
case 'backup_srv_dir': {
  $user = session_user(); if (!is_sup($user)) fail('اختيار مجلد النسخ للمشرف وحده', 403);
  $dir = trim((string) (body()['dir'] ?? ''));
  $err = bk_check_dir($dir); if ($err !== '') fail($err, 400);
  bk_save_state(['dir' => realpath($dir) ?: $dir]);
  out(['ok' => true, 'dir' => bk_dir()]);
}
case 'backup_srv_run': {
  $user = session_user(); if (!can_backup($user)) fail('للمشرف ومن يملك صلاحية البيانات', 403);
  @set_time_limit(600);
  try { out(['ok' => true] + bk_run('نسخة يدوية على الخادم', (string) $user['id'], (string) ($user['name'] ?? ''), 'manual')); }
  catch (Throwable $e) { bk_save_state(['lastError' => $e->getMessage(), 'errorAt' => now_ms()]); fail($e->getMessage(), 400); }
}
case 'backup_srv_get': {
  $user = session_user(); if (!can_backup($user)) fail('للمشرف ومن يملك صلاحية البيانات', 403);
  $name = (string) ($_GET['name'] ?? '');
  if (!preg_match('/^sqapa-[0-9_-]+\.json\.gz$/', $name)) fail('اسم غير صالح', 400);
  $f = (realpath(bk_dir()) ?: bk_dir()) . DIRECTORY_SEPARATOR . $name; if (!is_file($f)) fail('النسخة غير موجودة', 404);
  header('Content-Type: application/gzip'); header('Content-Length: ' . filesize($f)); header('Content-Disposition: attachment; filename="' . $name . '"');
  readfile($f); exit;
}

case 'lease': {
  /* حجز ذري: أول جهاز يطلب المهمة ينفذها، والباقون يتجاوزونها حتى انتهاء المدة */
  $user = session_user();
  if (!can_any($user, ['tickets.work', 'chat.answer', 'settings', 'loans.manage', 'inventory.manage'])) out(['ok' => false]);
  $b = body();
  $name = cut(preg_replace('/[^a-zA-Z0-9_:.-]/', '', (string) ($b['name'] ?? '')), 120);
  if ($name === '') fail('لم يُحدد اسم المهمة');
  $ttl = max(10000, min(DAY_MS, (int) ($b['ttl'] ?? 60000)));
  $t = now_ms(); $me = bin2hex(random_bytes(16));
  db()->prepare("INSERT INTO leases (name, holder, expires_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE holder = IF(expires_at < ?, VALUES(holder), holder), expires_at = IF(expires_at < ?, VALUES(expires_at), expires_at)")
    ->execute([$name, $me, $t + $ttl, $t, $t]);
  $st = db()->prepare("SELECT holder FROM leases WHERE name = ?");
  $st->execute([$name]);
  out(['ok' => $st->fetchColumn() === $me]);
}

case 'push': {
  $user = session_user(false);
  if (!$user) {
    if (!server_empty()) fail('غير مصرح: لا يوجد رمز جلسة', 401);
    if (!setup_allowed()) fail(SETUP_LOCAL_MSG, 403);
    $user = ['role' => 'supervisor', 'id' => 'bootstrap'];
  }
  $b = body();
  $ops = $b['ops'] ?? [];
  if (!is_array($ops) || !count($ops)) out(['rev' => current_rev(), 'applied' => [], 'conflicts' => []]);
  if (count($ops) > 2000) fail('عدد العمليات كبير جداً في طلب واحد');
  /* الجولة 41: نسخة الطلب بالكائنات كما أرسلها المتصفح. فك JSON إلى مصفوفات PHP يحوّل الكائن الفارغ {} إلى قائمة []،
     فتعود الخرائط الفارغة (مثل تعيين القوالب للاستمارات) قائمةً، وتضيع مفاتيحها التالية بصمت. تُحفظ البيانات كما وصلت
     ما دام الخادم لم يغيّر فيها شيئاً */
  $bo = json_decode((string) file_get_contents('php://input')); $objOps = is_object($bo) && isset($bo->ops) && is_array($bo->ops) ? $bo->ops : [];
  $pdo = db();
  $applied = []; $conflicts = [];
  $pdo->beginTransaction();
  try {
    $rev = bump_rev();
    $GLOBALS['PUSH_BATCH'] = [];
    foreach ($ops as $op0) if (is_array($op0) && empty($op0['deleted']) && is_array($op0['data'] ?? null)) $GLOBALS['PUSH_BATCH'][(string) ($op0['store'] ?? '') . '|' . (string) ($op0['id'] ?? '')] = $op0['data'];
    $sel = $pdo->prepare("SELECT rev, data, deleted FROM docs WHERE store = ? AND doc_id = ? FOR UPDATE");
    $ins = $pdo->prepare("INSERT INTO docs (store, doc_id, rev, updated_at, deleted, data) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE rev = VALUES(rev), updated_at = VALUES(updated_at), deleted = VALUES(deleted), data = VALUES(data)");
    /* العمليات المترابطة (مثل الصرف: الرصيد والحركة والوحدات) تصل بمعرّف مجموعة g، فتُحفظ كلها أو لا يُحفظ منها شيء:
       لا تبقى حركة دون أثرها في الرصيد حين يعمل جهازان على الرصيد نفسه في اللحظة نفسها */
    $units = []; $pos = [];
    foreach ($ops as $oi => $op) {
      if (!is_array($op)) continue;
      $op['__oi'] = $oi;
      $g = preg_replace('/[^A-Za-z0-9_-]/', '', (string) ($op['g'] ?? ''));
      if ($g === '') { $units[] = [$op]; continue; }
      if (!isset($pos[$g])) { $pos[$g] = count($units); $units[] = []; }
      $units[$pos[$g]][] = $op;
    }
    foreach ($units as $ui => $unit) {
      $atomic = count($unit) > 1; $uA = []; $uC = [];
      if ($atomic) $pdo->exec("SAVEPOINT u$ui");
      foreach ($unit as $op) {
        $store = (string) ($op['store'] ?? '');
        $id = (string) ($op['id'] ?? '');
        if ($store === '' || $id === '') continue;
        $sel->execute([$store, $id]);
        $cur = $sel->fetch();
        $curData = $cur ? (json_decode($cur['data'], true) ?: []) : null;
        $deleted = !empty($op['deleted']) ? 1 : 0;
        /* حذف سجل لا وجود له على الخادم (أُنشئ وحُذف قبل أن يُرسل، فيُرسل الحذف وحده): لا شيء يُحذف.
           كان يُفحص على سجل فارغ فيُرفض في الجداول التي تتحقق من صاحب السجل، وتظهر «رفض الخادم» دون خطأ */
        if ($deleted && (!$cur || (int) $cur['deleted'])) { $uA[] = ['store' => $store, 'id' => $id, 'rev' => $cur ? (int) $cur['rev'] : 0]; continue; }
        /* الحذف لا يحمل بيانات: يُفحص على السجل الحالي، وإلا رُفض كل حذف من غير المشرف (كان authorize يعيد null).
           والبيانات تحمل مفتاحها: كل جهاز يحفظ السجل بمفتاح بياناته، فسجل بمفتاح غير مفتاح عمليته كان يكتب فوق سجل آخر
           لا يملكه صاحب الطلب، في كل جهاز يستلمه */
        $badKey = !$deleted && is_array($op['data'] ?? null) && doc_key($store, $op['data']) !== $id;
        $allowed = $badKey ? null : authorize($user, $store, $curData, $deleted ? ($curData ?? []) : ($op['data'] ?? null), (bool) $deleted);
        if ($allowed === null) {
          error_log('sqapa deny: ' . ($user['role'] ?? '?') . ' ' . ($user['id'] ?? '?') . ' ' . ($deleted ? 'del' : 'put') . " $store/$id");
          /* رفض: نعيد النسخة الصحيحة من الخادم ليرجع إليها المتصفح */
          $back = $curData; if ($store === 'users' && is_array($back)) $back = strip_user($back);
          $uC[] = ['store' => $store, 'id' => $id, 'rev' => $cur ? (int) $cur['rev'] : 0, 'deleted' => $cur ? (int) $cur['deleted'] : 0, 'data' => $back, 'reason' => 'no_permission'];
          continue;
        }
        $orig = $op['data'] ?? null;
        $op['data'] = $deleted ? null : $allowed;
        $expected = (int) ($op['rev'] ?? 0);
        /* إعادة إنشاء سجل محذوف بمفتاحه الثابت (مثل اسم إجازة حُذف ثم أُضيف): الجهاز لا يعرف نسخة المحذوف فيرسل 0؛ ليس تعارضاً */
        $recreate = $cur && (int) $cur['deleted'] && $expected === 0 && !$deleted;
        if ($cur && $expected !== (int) $cur['rev'] && $expected !== -1 && !$recreate) {
          $data = json_decode($cur['data'], true);
          if ($store === 'users' && is_array($data)) $data = strip_user($data);
          $uC[] = ['store' => $store, 'id' => $id, 'rev' => (int) $cur['rev'], 'deleted' => (int) $cur['deleted'], 'data' => $data, 'reason' => 'conflict'];
          continue;
        }
        $data = $op['data'] ?? null;
        if ($store === 'users' && is_array($data) && $cur && !(int) $cur['deleted']) {
          $old = json_decode($cur['data'], true) ?: [];
          /* كلمة المرور ونوعها (مؤقتة) لا يتغيران إلا عبر passwd: نسخة قديمة محفوظة في متصفح ما لا تعيد كلمة مرور سابقة،
             ولا يُسقط صاحب الحساب إلزامه بالتغيير بكتابة سجله */
          if (isset($old['pass'])) $data['pass'] = $old['pass']; else unset($data['pass']);
          if (isset($old['passChangedAt'])) $data['passChangedAt'] = $old['passChangedAt'];
          if (!empty($old['pwTemp'])) $data['pwTemp'] = 1; else unset($data['pwTemp']);
        }
        $json = null;
        if (!$deleted && $store !== 'users' && is_array($orig) && $allowed === $orig) { $oo = $objOps[$op['__oi'] ?? -1] ?? null; if (is_object($oo) && isset($oo->data) && is_object($oo->data)) $json = json_encode($oo->data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); }
        if ($json === null || $json === false) $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
        if ($json !== false && strlen($json) > max_doc_bytes()) { $uC[] = ['store' => $store, 'id' => $id, 'reason' => 'too_large', 'size' => strlen($json), 'max' => max_doc_bytes()]; continue; }
        $ins->execute([$store, $id, $rev, now_ms(), $deleted, $json === false ? '{}' : $json]);
        $uA[] = ['store' => $store, 'id' => $id, 'rev' => $rev];
        /* رد جديد على استبيان: يسجّل الخادم بنفسه أن المستخدم شارك، فلا يُكرَّر الرد ولو تجاوز أحد الواجهة */
        if ($store === 'surveyResponses' && !$deleted && !$cur && is_array($data)) {
          $sid = (string) ($data['surveyId'] ?? ''); $mid = $sid . ':' . (string) ($user['id'] ?? '');
          if ($sid !== '' && !doc_get('surveyMarks', $mid)) {
            $ins->execute(['surveyMarks', $mid, $rev, now_ms(), 0, json_encode(['id' => $mid, 'surveyId' => $sid, 'userId' => (string) ($user['id'] ?? ''), 'at' => now_ms()], JSON_UNESCAPED_UNICODE)]);
            $uA[] = ['store' => 'surveyMarks', 'id' => $mid, 'rev' => $rev];
          }
        }
      }
      $hard = array_values(array_filter($uC, fn($c) => in_array($c['reason'] ?? '', ['conflict', 'no_permission', 'too_large'], true)));
      if ($atomic && $hard) {
        $pdo->exec("ROLLBACK TO SAVEPOINT u$ui");
        $failed = []; foreach ($uC as $c) $failed[$c['store'] . '|' . $c['id']] = $c;
        foreach ($unit as $op) {
          $st0 = (string) ($op['store'] ?? ''); $id0 = (string) ($op['id'] ?? '');
          if ($st0 === '' || $id0 === '') continue;
          if (isset($failed["$st0|$id0"])) { $conflicts[] = $failed["$st0|$id0"]; continue; }
          /* بقية المجموعة تعود كما هي على الخادم (والسجل الجديد يُحذف من الجهاز) */
          $sel->execute([$st0, $id0]); $cur0 = $sel->fetch();
          $d0 = $cur0 ? json_decode($cur0['data'], true) : null; if ($st0 === 'users' && is_array($d0)) $d0 = strip_user($d0);
          $conflicts[] = ['store' => $st0, 'id' => $id0, 'rev' => $cur0 ? (int) $cur0['rev'] : 0, 'deleted' => $cur0 ? (int) $cur0['deleted'] : 1, 'data' => $cur0 ? $d0 : null, 'reason' => 'group'];
        }
      } else { $applied = array_merge($applied, $uA); $conflicts = array_merge($conflicts, $uC); }
      if ($atomic) $pdo->exec("RELEASE SAVEPOINT u$ui");
    }
    $pdo->commit();
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    fail_db('تعذر حفظ التغييرات', $e);
  }
  out(['rev' => current_rev(), 'applied' => $applied, 'conflicts' => $conflicts]);
}

case 'seq': {
  $user = session_user();
  $b = body();
  $names = $b['names'] ?? [];
  if (!is_array($names) || !count($names)) fail('لم تُحدد العدادات المطلوبة');
  /* عدادات معروفة فقط، والموظف يحجز رقم بلاغ واحداً في كل طلب */
  $self = self_plain($user);
  foreach (array_keys($names) as $nm) if (!in_array((string) $nm, SEQ_NAMES, true) || ($self && (string) $nm !== 'ticket')) fail('عداد غير معروف', 403);
  $pdo = db();
  $outv = [];
  $pdo->beginTransaction();
  try {
    foreach ($names as $name => $count) {
      $name = (string) $name;
      $n = $self ? 1 : max(1, min(500, (int) $count));
      $pdo->prepare("INSERT IGNORE INTO counters (name, value) VALUES (?, 0)")->execute(['seq:' . $name]);
      /* الحجز يبدأ بعد أعلى رقم معروف: العداد، أو نسخته المتزامنة إن سبقته (أرقام أُعطيت على جهاز دون اتصال) */
      $m = doc_get('meta', 'seq:' . $name);
      $mv = $m && !(int) $m['deleted'] ? (int) ((json_decode((string) $m['data'], true) ?: [])['value'] ?? 0) : 0;
      if ($mv > 0) $pdo->prepare("UPDATE counters SET value = GREATEST(value, ?) WHERE name = ?")->execute([$mv, 'seq:' . $name]);
      $pdo->prepare("UPDATE counters SET value = LAST_INSERT_ID(value + ?) WHERE name = ?")->execute([$n, 'seq:' . $name]);
      $end = (int) $pdo->lastInsertId();
      $outv[$name] = ['start' => $end - $n + 1, 'end' => $end];
    }
    $pdo->commit();
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    fail_db('تعذر توليد الأرقام', $e);
  }
  out(['seq' => $outv]);
}

case 'seqset': {
  $user = session_user(false);
  if (!$user) { if (!server_empty()) fail('غير مصرح', 401); if (!setup_allowed()) fail(SETUP_LOCAL_MSG, 403); }
  elseif (($user['role'] ?? '') !== 'supervisor') fail('هذه العملية للمشرف فقط', 403);
  $b = body();
  $names = is_array($b['names'] ?? null) ? $b['names'] : [];
  foreach ($names as $name => $value) {
    if (!in_array((string) $name, SEQ_NAMES, true)) continue;
    $st = db()->prepare("INSERT INTO counters (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = GREATEST(value, VALUES(value))");
    $st->execute(['seq:' . $name, max(0, min(99999999, (int) $value))]);
  }
  out(['ok' => true]);
}

case 'upload': {
  global $CONFIG;
  $user = session_user();
  if (empty($_FILES['file'])) fail('لم يصل أي ملف');
  $f = $_FILES['file'];
  if (($f['error'] ?? 1) !== UPLOAD_ERR_OK) fail('فشل رفع الملف');
  if ($f['size'] > ($CONFIG['max_upload_mb'] * 1024 * 1024)) fail('حجم الملف أكبر من المسموح');
  $id = (string) ($_POST['id'] ?? bin2hex(random_bytes(12)));
  $id = preg_replace('/[^A-Za-z0-9_.-]/', '', $id);
  $dir = rtrim($CONFIG['files_dir'], '/\\');
  if (!is_dir($dir)) @mkdir($dir, 0775, true);
  /* منع فتح المرفقات مباشرة من المتصفح إن كان المجلد داخل htdocs: لا تُقرأ إلا عبر api.php بجلسة صالحة */
  if (!is_file($dir . '/.htaccess')) @file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n");
  if (!is_file($dir . '/index.html')) @file_put_contents($dir . '/index.html', '');
  if ($id === '') $id = bin2hex(random_bytes(12));
  $path = $dir . DIRECTORY_SEPARATOR . $id . '.bin';
  /* معرّف موجود مسبقاً: لا يُستبدل ملف مستخدم آخر (إعادة المحاولة تُعد ناجحة دون كتابة) */
  $ex = db()->prepare("SELECT size FROM files WHERE id = ?");
  $ex->execute([$id]);
  if ($ex->fetch() && is_file($path)) out(['ok' => true, 'id' => $id, 'size' => (int) filesize($path), 'existing' => true]);
  if (!move_uploaded_file($f['tmp_name'], $path)) fail('تعذر حفظ الملف على الخادم', 500);
  $st = db()->prepare("INSERT INTO files (id, name, type, size, created, owner) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), type = VALUES(type), size = VALUES(size)");
  $st->execute([$id, cut((string) ($_POST['name'] ?? $f['name']), 240), cut((string) ($_POST['type'] ?? $f['type']), 110), (int) $f['size'], now_ms(), (string) $user['id']]);
  out(['ok' => true, 'id' => $id, 'size' => (int) $f['size']]);
}

case 'file': {
  global $CONFIG;
  $user = session_user();
  $id = preg_replace('/[^A-Za-z0-9_.-]/', '', (string) ($_GET['id'] ?? ''));
  if ($id === '') fail('لم يُحدد الملف');
  $st = db()->prepare("SELECT name, type, size, owner FROM files WHERE id = ?");
  $st->execute([$id]);
  $row = $st->fetch();
  $path = rtrim($CONFIG['files_dir'], '/\\') . DIRECTORY_SEPARATOR . $id . '.bin';
  if (!$row || !is_file($path)) fail('الملف غير موجود', 404);
  /* الموظف ينزّل مرفقاته ومرفقات بلاغاته فقط؛ معرّف الملف وحده لم يعد يكفي لتنزيل مرفقات الآخرين */
  if (is_self_scope(sync_scope($user)) && empty(pull_full($user)['attachments']) && !file_visible($user, $id, $row) && !vfont_file($id)) fail('الملف غير موجود', 404);
  /* تُعرض داخل المتصفح الأنواع الآمنة فقط؛ HTML وSVG وغيرها تُنزّل كملف ولا تُنفّذ داخل نطاق النظام (حماية من XSS) */
  $type = strtolower(trim(explode(';', (string) $row['type'])[0]));
  $inline = in_array($type, ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/bmp', 'application/pdf', 'video/mp4', 'audio/mpeg'], true);
  $name = (string) $row['name'];
  $ascii = preg_replace('/[^A-Za-z0-9._-]/', '_', $name) ?: 'file';
  header_remove('Content-Type');
  header_remove('Cache-Control');
  header('Content-Type: ' . ($inline ? $type : 'application/octet-stream'));
  header('Content-Length: ' . filesize($path));
  header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . '; filename="' . $ascii . '"; filename*=UTF-8\'\'' . rawurlencode($name));
  if ($type !== 'application/pdf') header("Content-Security-Policy: default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; sandbox");
  /* محتوى الملف لا يتغير أبداً لنفس المعرّف: يُحفظ في ذاكرة المتصفح بدل تنزيله في كل فتح للبلاغ */
  header('Cache-Control: private, max-age=31536000, immutable');
  readfile($path);
  exit;
}

/* حذف بيانات التجربة قبل التشغيل الرسمي: للمشرف فقط، ويُطلب كتابة عبارة التأكيد.
   تُحذف السجلات كعلامات حذف حتى تُزال من كل الأجهزة عند مزامنتها، وتُحذف ملفاتها، ويُعاد ترقيم العدادات */
case 'wipe': {
  global $CONFIG;
  $user = session_user();
  if (!is_sup($user)) fail('هذه العملية للمشرف فقط', 403);
  $b = body();
  if (trim((string) ($b['confirm'] ?? '')) !== 'حذف بيانات التجربة') fail('عبارة التأكيد غير صحيحة', 400);
  $groups = [
    'tickets' => ['tickets', 'ticketEvents', 'attachments'],
    'chats' => ['chats', 'chatMsgs'],
    'notifications' => ['notifications'],
    'inventory' => ['items', 'stock', 'deptStock', 'unitStock', 'workstations', 'deptLends', 'movements', 'loans', 'assets', 'vouchers', 'maintenance'],
    'works' => ['worklog', 'workFolders', 'workItems'],
    'surveys' => ['surveys', 'surveyResponses', 'surveyMarks'],
    'announcements' => ['announcements'],
    'extmaint' => ['extmaint'],
    'mtrack' => ['mtrack'],
    'cards' => ['accessCards'],
    'vault' => ['vault', 'noteGroups', 'noteReads'],
    'leaves' => ['leaves'],
    'org' => ['departments', 'deptUnits', 'locations', 'orgLog'],
    'catalog' => ['itemCategories', 'warehouses', 'printers', 'brandIcons'],
    'kb' => ['kb', 'replies', 'templates'],
    'forms' => ['forms'],
    'activity' => ['activity'],
  ];
  $seqOf = ['tickets' => ['seq:ticket'], 'inventory' => ['seq:item', 'seq:loan', 'seq:voucher'], 'extmaint' => ['seq:extmaint'], 'mtrack' => ['seq:mtrack'], 'cards' => ['seq:card']];
  $pick = array_values(array_intersect(array_keys($groups), array_map('strval', (array) ($b['groups'] ?? []))));
  $userIds = array_values(array_filter(array_map('strval', (array) ($b['userIds'] ?? []))));
  $users = !empty($b['users']) || $userIds;
  if (!$pick && !$users) fail('اختر البيانات المراد حذفها', 400);
  if (in_array('inventory', $pick, true) && inv_del_locked()) fail('حذف الأجهزة مقفل: افتحه أولاً من «أقفال المخزن والعهد» ثم أعد المحاولة', 409);
  $stores = []; foreach ($pick as $g) $stores = array_merge($stores, $groups[$g]);
  $pdo = db(); $counts = []; $files = [];
  $pdo->beginTransaction();
  try {
    $rev = bump_rev(1); $t = now_ms();
    if ($stores) {
      $in = implode(',', array_fill(0, count($stores), '?'));
      $q = $pdo->prepare("SELECT store, COUNT(*) c FROM docs WHERE deleted = 0 AND store IN ($in) GROUP BY store");
      $q->execute($stores);
      foreach ($q->fetchAll() as $r) $counts[$r['store']] = (int) $r['c'];
      $q = $pdo->prepare("SELECT JSON_UNQUOTE(JSON_EXTRACT(data, '$.fileId')) f FROM docs WHERE deleted = 0 AND store IN ($in) AND JSON_EXTRACT(data, '$.fileId') IS NOT NULL");
      $q->execute($stores);
      foreach ($q->fetchAll() as $r) if ($r['f']) $files[] = (string) $r['f'];
      $pdo->prepare("UPDATE docs SET deleted = 1, data = '{}', rev = ?, updated_at = ? WHERE deleted = 0 AND store IN ($in)")->execute(array_merge([$rev, $t], $stores));
    }
    if ($users) {
      /* الحسابات التجريبية: يبقى حساب المشرف الحالي وكل المشرفين وحسابات النظام */
      $q = $pdo->query("SELECT doc_id, data FROM docs WHERE store = 'users' AND deleted = 0");
      $del = [];
      foreach ($q->fetchAll() as $r) {
        $d = json_decode($r['data'], true) ?: [];
        if ($r['doc_id'] === (string) $user['id'] || ($d['role'] ?? '') === 'supervisor' || ($d['role'] ?? '') === 'monitor' || !empty($d['system'])) continue;
        /* الحسابات المختارة بالاسم فقط، أو كل الحسابات غير المحمية في الطلبات القديمة */
        if ($userIds && !in_array((string) $r['doc_id'], $userIds, true)) continue;
        $del[] = $r['doc_id'];
      }
      if ($del) {
        $in = implode(',', array_fill(0, count($del), '?'));
        $pdo->prepare("UPDATE docs SET deleted = 1, data = '{}', rev = ?, updated_at = ? WHERE store = 'users' AND doc_id IN ($in)")->execute(array_merge([$rev, $t], $del));
        try { $pdo->prepare("DELETE FROM sessions WHERE user_id IN ($in)")->execute($del); } catch (Throwable $e) { /* جدول الجلسات باسم مختلف */ }
      }
      $counts['users'] = count($del);
    }
    foreach ($pick as $g) foreach ($seqOf[$g] ?? [] as $name) $pdo->prepare("DELETE FROM counters WHERE name = ?")->execute([$name]);
    if ($files) { $in = implode(',', array_fill(0, count($files), '?')); $pdo->prepare("DELETE FROM files WHERE id IN ($in)")->execute($files); }
    $pdo->commit();
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    fail_db('تعذر حذف البيانات', $e);
  }
  $dir = rtrim((string) ($CONFIG['files_dir'] ?? ''), '/\\');
  if ($dir !== '') foreach ($files as $f) { $f = preg_replace('/[^A-Za-z0-9_.-]/', '', $f); if ($f !== '') @unlink($dir . DIRECTORY_SEPARATOR . $f . '.bin'); }
  out(['ok' => true, 'rev' => current_rev(), 'counts' => (object) $counts, 'files' => count($files)]);
}

case 'svstats': {
  $user = session_user();
  $sid = (string) ($_GET['id'] ?? '');
  $s = survey_doc($sid); if (!$s) fail('الاستبيان غير موجود', 404);
  $me = (string) $user['id'];
  if (!can($user, 'surveys.manage') && !(!empty($s['showResults']) && doc_get('surveyMarks', "$sid:$me"))) fail('النتائج غير متاحة لهذا الاستبيان', 403);
  $types = []; foreach ((array) ($s['questions'] ?? []) as $q) if (is_array($q)) $types[(string) ($q['id'] ?? '')] = (string) ($q['t'] ?? '');
  $st = db()->prepare("SELECT data FROM docs WHERE store = 'surveyResponses' AND deleted = 0 AND doc_id LIKE ?");
  $st->execute([survey_like($sid)]);
  $agg = []; $n = 0;
  foreach ($st->fetchAll() as $r) {
    $d = json_decode($r['data'], true); if (!is_array($d)) continue; $n++;
    foreach ((array) ($d['answers'] ?? []) as $qid => $v) {
      $qid = (string) $qid; $t = $types[$qid] ?? '';
      if ($t === '' || in_array($t, ['text', 'textarea', 'date', 'section'], true)) continue;
      if (!isset($agg[$qid])) $agg[$qid] = ['n' => 0, 'c' => [], 'sum' => 0, 'num' => 0, 'rows' => []];
      $agg[$qid]['n']++;
      if ($t === 'matrix' && is_array($v)) { foreach ($v as $row => $k) { $row = (string) $row; if (!isset($agg[$qid]['rows'][$row])) $agg[$qid]['rows'][$row] = ['n' => 0, 'sum' => 0]; $agg[$qid]['rows'][$row]['n']++; $agg[$qid]['rows'][$row]['sum'] += (float) $k; } continue; }
      foreach ((is_array($v) ? $v : [$v]) as $x) {
        if (!is_scalar($x)) continue;
        $k = (string) $x; $agg[$qid]['c'][$k] = ($agg[$qid]['c'][$k] ?? 0) + 1;
        if (is_int($x) || is_float($x)) { $agg[$qid]['sum'] += $x; $agg[$qid]['num']++; }
      }
    }
  }
  foreach ($agg as &$a) { $a['c'] = (object) $a['c']; $a['rows'] = (object) $a['rows']; $a['texts'] = []; } unset($a);
  out(['n' => $n, 'q' => (object) $agg]);
}

/* ══ الجولة 47: سلامة أرصدة المخزن — المرجع هو الخادم لا الجهاز ══
   inv_item: سجلات الصنف (الصنف، وأرصدة مخازنه، ووحداته) من الخادم مباشرة، فيُصلح الجهاز ما نقص في مزامنته عند الصرف.
   inv_health: لكل صنف: الرصيد الكلي، وأرصدة المخازن، ودفتر الحركات، والوحدات المسلسلة في المخزن، والمخازن الموجودة */
case 'inv_item': {
  $user = session_user();
  if (!is_sup($user) && !can_any($user, array_merge(INV_PERMS, ['inventory.read']))) fail('للمخولين بالمخزن فقط', 403);
  $id = (string) ($_GET['item'] ?? ''); if ($id === '' || strlen($id) > 120) fail('صنف غير صالح', 400);
  $q = db()->prepare("SELECT store, doc_id, rev, deleted, data FROM docs WHERE (store = 'items' AND doc_id = ?) OR (store = 'stock' AND SUBSTRING_INDEX(doc_id, '|', -1) = ?) OR (store = 'assets' AND deleted = 0 AND JSON_UNQUOTE(JSON_EXTRACT(data, '$.itemId')) = ?)");
  $q->execute([$id, $id, $id]);
  $docs = [];
  foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $r) { $dd = (int) $r['deleted']; $docs[] = ['store' => $r['store'], 'id' => $r['doc_id'], 'rev' => (int) $r['rev'], 'deleted' => $dd, 'data' => $dd ? null : json_decode((string) $r['data'])]; }
  out(['docs' => $docs]);
}
case 'inv_health': {
  $user = session_user();
  if (!is_sup($user) && !can_any($user, array_merge(INV_PERMS, ['inventory.read']))) fail('للمخولين بالمخزن فقط', 403);
  $pdo = db(); $J = fn(string $f) => "JSON_UNQUOTE(JSON_EXTRACT(data, '$.$f'))";
  $items = [];
  foreach ($pdo->query("SELECT doc_id, {$J('name')} n, {$J('onHand')} oh, {$J('archived')} ar FROM docs WHERE store = 'items' AND deleted = 0")->fetchAll(PDO::FETCH_ASSOC) as $r) $items[$r['doc_id']] = ['n' => (string) $r['n'], 'oh' => round((float) $r['oh'], 3), 'ar' => in_array((string) $r['ar'], ['1', 'true'], true) ? 1 : 0];
  $wh = $pdo->query("SELECT doc_id FROM docs WHERE store = 'warehouses' AND deleted = 0")->fetchAll(PDO::FETCH_COLUMN);
  $grp = function (string $sql) use ($pdo) { $o = []; foreach ($pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC) as $r) $o[(string) $r['i']][(string) $r['w']] = round((float) $r['q'], 3); return (object) array_map(fn($x) => (object) $x, $o); };
  $stock = $grp("SELECT {$J('itemId')} i, {$J('warehouseId')} w, SUM(CAST(COALESCE({$J('qty')}, '0') AS DECIMAL(14,3))) q FROM docs WHERE store = 'stock' AND deleted = 0 GROUP BY i, w");
  $ledger = $grp("SELECT {$J('itemId')} i, {$J('warehouseId')} w, SUM(CAST(COALESCE({$J('delta')}, '0') AS DECIMAL(14,3))) q FROM docs WHERE store = 'movements' AND deleted = 0 AND COALESCE({$J('warehouseId')}, '') <> '' GROUP BY i, w");
  $units = $grp("SELECT {$J('itemId')} i, COALESCE({$J('warehouseId')}, '') w, COUNT(*) q FROM docs WHERE store = 'assets' AND deleted = 0 AND {$J('status')} = 'in_store' GROUP BY i, w");
  out(['items' => (object) $items, 'wh' => $wh, 'stock' => $stock, 'ledger' => $ledger, 'units' => $units, 'at' => now_ms()]);
}
case 'diag': {
  /* فحص سرعة الخادم وإعداداته: يظهر للمشرف في نافذة «المزامنة والخادم» */
  $user = session_user();
  if (!is_sup($user)) fail('هذه الصفحة للمشرف فقط', 403);
  global $CONFIG;
  $t0 = microtime(true);
  try { $p = new PDO(sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', strtolower((string) $CONFIG['host']) === 'localhost' ? '127.0.0.1' : $CONFIG['host'], $CONFIG['port'], $CONFIG['database']), $CONFIG['user'], $CONFIG['password']); $p = null; } catch (Throwable $e) { /* يظهر في القياس */ }
  $connect = round((microtime(true) - $t0) * 1000, 1);
  $t0 = microtime(true); for ($i = 0; $i < 20; $i++) db()->query('SELECT 1')->fetchColumn(); $query = round((microtime(true) - $t0) * 1000 / 20, 2);
  $t0 = microtime(true); db()->query("SELECT COUNT(*) FROM docs WHERE rev > " . max(0, current_rev() - 200))->fetchColumn(); $pullq = round((microtime(true) - $t0) * 1000, 1);
  $g = function (string $v) { try { return db()->query("SELECT @@global.$v")->fetchColumn(); } catch (Throwable $e) { return null; } };
  $status = []; foreach (db()->query("SHOW GLOBAL STATUS WHERE Variable_name IN ('Threads_connected','Max_used_connections','Uptime')")->fetchAll() as $r) $status[$r['Variable_name']] = (int) $r['Value'];
  $size = (int) db()->query("SELECT COALESCE(SUM(data_length + index_length),0) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()")->fetchColumn();
  $op = function_exists('opcache_get_status') ? @opcache_get_status(false) : false;
  $sd = sys_default_users();
  $dups = []; try { $dups = db()->query("SELECT LOWER(TRIM(JSON_UNQUOTE(JSON_EXTRACT(data, '$.username')))) u FROM docs WHERE store = 'users' AND deleted = 0 GROUP BY u HAVING u <> '' AND COUNT(*) > 1")->fetchAll(PDO::FETCH_COLUMN); } catch (Throwable $e) { /* MySQL قديم بلا دوال JSON */ }
  $checks = [
    ['opcache', 'تسريع PHP (OPcache)', !empty($op['opcache_enabled']), 'فعّل zend_extension=opcache و opcache.enable=1 في php.ini'],
    ['connect', "زمن الاتصال بقاعدة البيانات: {$connect} ms", $connect < 50, 'أكثر من 50ms: اجعل host في config.php = 127.0.0.1 وأضف skip-name-resolve في my.ini'],
    ['query', "زمن الاستعلام: {$query} ms", $query < 5, 'الخادم مشغول أو القرص بطيء'],
    ['maxconn', 'الحد الأقصى للاتصالات: ' . $g('max_connections'), (int) $g('max_connections') >= 1000, 'max_connections=1000 في my.ini'],
    ['tcache', 'ذاكرة خيوط الاتصال: ' . $g('thread_cache_size'), (int) $g('thread_cache_size') >= 64, 'thread_cache_size=128 في my.ini'],
    ['pool', 'ذاكرة قاعدة البيانات: ' . round((int) $g('innodb_buffer_pool_size') / 1048576) . ' MB', (int) $g('innodb_buffer_pool_size') >= 268435456, 'innodb_buffer_pool_size=512M في my.ini'],
    ['packet', 'أقصى حجم للسجل: ' . round((int) $g('max_allowed_packet') / 1048576) . ' MB', (int) $g('max_allowed_packet') >= 33554432, 'max_allowed_packet=64M في my.ini'],
    ['flush', 'كتابة السجل على القرص: ' . $g('innodb_flush_log_at_trx_commit'), (int) $g('innodb_flush_log_at_trx_commit') !== 1, 'اختياري لتسريع الحفظ: innodb_flush_log_at_trx_commit=2'],
    ['syspw', 'كلمات مرور الحسابات الأساسية' . ($sd ? ': ' . implode('، ', $sd) . ' بالكلمة الافتراضية' : ''), !$sd, 'غيّرها من صفحة «كلمات المرور»: الكلمة الافتراضية معروفة لكل من لديه نسخة من النظام'],
    ['dupuser', 'أسماء دخول مكررة' . ($dups ? ': ' . implode('، ', array_slice($dups, 0, 8)) : ''), !$dups, 'من قبل فرض التفرد: عدّل اسم الدخول لأحد الحسابين أو أوقفه من صفحة المستخدمين'],
  ];
  out(['php' => PHP_VERSION, 'mysql' => (string) $g('version'), 'connect_ms' => $connect, 'query_ms' => $query, 'pull_ms' => $pullq, 'status' => $status, 'db_bytes' => $size, 'docs' => (int) db()->query('SELECT COUNT(*) FROM docs')->fetchColumn(), 'online' => presence_count($user),
    'checks' => array_map(fn($c) => ['key' => $c[0], 'label' => $c[1], 'ok' => (bool) $c[2], 'fix' => $c[3]], $checks)]);
}

case 'stats': {
  $user = session_user();
  if (($user['role'] ?? '') !== 'supervisor') fail('هذه الصفحة للمشرف فقط', 403);
  $rows = db()->query("SELECT store, COUNT(*) c, SUM(deleted) d FROM docs GROUP BY store ORDER BY c DESC")->fetchAll();
  $sessions = (int) db()->query("SELECT COUNT(*) c FROM sessions WHERE expires > " . now_ms())->fetch()['c'];
  $files = db()->query("SELECT COUNT(*) c, COALESCE(SUM(size),0) s FROM files")->fetch();
  out(['rev' => current_rev(), 'stores' => $rows, 'sessions' => $sessions, 'files' => ['count' => (int) $files['c'], 'bytes' => (int) $files['s']]]);
}

default:
  fail('إجراء غير معروف: ' . $action, 404);
}
