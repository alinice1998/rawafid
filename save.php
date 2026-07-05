<?php
// save.php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");

// Get the raw POST data
$rawData = file_get_contents("php://input");

if (!$rawData) {
    http_response_code(400);
    echo json_encode(["error" => "No data provided"]);
    exit;
}

$request = json_decode($rawData, true);

if (!$request || !isset($request['path']) || !isset($request['data'])) {
    http_response_code(400);
    echo json_encode(["error" => "Invalid request format. Expected path and data."]);
    exit;
}

$targetPath = __DIR__ . '/' . $request['path'];
$data = $request['data'];

// Ensure directory exists
$dir = dirname($targetPath);
if (!is_dir($dir)) {
    mkdir($dir, 0777, true);
}

// Write the file
$result = file_put_contents($targetPath, is_string($data) ? $data : json_encode($data, JSON_UNESCAPED_UNICODE));

if ($result !== false) {
    echo json_encode(["success" => true, "path" => $request['path']]);
} else {
    http_response_code(500);
    echo json_encode(["error" => "Failed to write file: " . $request['path']]);
}
?>
