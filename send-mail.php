<?php

declare(strict_types=1);

require __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Method not allowed');
}

$formType = $_POST['form_type'] ?? 'contact';
$returnPage = $formType === 'commission' ? 'commission.html' : 'contact.html';

// Honeypot field: bots commonly fill it; humans never see it.
if (!empty($_POST['website'])) {
    header("Location: {$returnPage}?status=sent");
    exit;
}

function cleanLine(string $value, int $maxLength): string
{
    $value = trim(str_replace(["\r", "\n"], ' ', $value));
    return function_exists('mb_substr')
        ? mb_substr($value, 0, $maxLength)
        : substr($value, 0, $maxLength);
}

function cleanText(string $value, int $maxLength): string
{
    $value = trim($value);
    return function_exists('mb_substr')
        ? mb_substr($value, 0, $maxLength)
        : substr($value, 0, $maxLength);
}

$name = cleanLine((string) ($_POST['name'] ?? ''), 100);
$email = filter_var(trim((string) ($_POST['email'] ?? '')), FILTER_VALIDATE_EMAIL);
$message = cleanText((string) ($_POST['message'] ?? ''), 5000);

if ($name === '' || $email === false || $message === '') {
    header("Location: {$returnPage}?status=error");
    exit;
}

$labels = [
    'contact' => [
        'subject' => 'Subject',
    ],
    'commission' => [
        'phone' => 'Phone',
        'size' => 'Approximate size',
        'budget' => 'Budget range',
        'timeline' => 'Preferred completion date',
        'reference_url' => 'Reference link',
    ],
];

$isCommission = $formType === 'commission';
$subjectDetail = cleanLine((string) ($_POST['subject'] ?? ''), 160);
$mailSubject = $isCommission
    ? "New commission request from {$name}"
    : "Website enquiry: " . ($subjectDetail !== '' ? $subjectDetail : $name);

$body = [
    $isCommission ? 'COMMISSION REQUEST' : 'CONTACT ENQUIRY',
    str_repeat('=', 36),
    "Name: {$name}",
    "Email: {$email}",
];

foreach ($labels[$isCommission ? 'commission' : 'contact'] as $field => $label) {
    $value = cleanLine((string) ($_POST[$field] ?? ''), 500);
    if ($value !== '') {
        $body[] = "{$label}: {$value}";
    }
}

$body[] = '';
$body[] = 'Message:';
$body[] = $message;

$headers = [
    'From: Collage of Colors Website <' . $senderEmail . '>',
    'Reply-To: ' . $name . ' <' . $email . '>',
    'Content-Type: text/plain; charset=UTF-8',
    'X-Mailer: PHP/' . PHP_VERSION,
];

$sent = mail(
    $recipientEmail,
    $mailSubject,
    implode(PHP_EOL, $body),
    implode("\r\n", $headers)
);

header("Location: {$returnPage}?status=" . ($sent ? 'sent' : 'error'));
exit;
