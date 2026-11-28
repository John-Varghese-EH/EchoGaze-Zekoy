#include <Arduino.h>
#include "Config.h"
#include "Feedback.h"
#include "NetworkTask.h"
#include "SensorTask.h"
#include "FirebaseSync.h"
#include <nvs_flash.h>

// Global Instances & Queues
volatile int currentFlexThreshold = DEFAULT_FLEX_THRESHOLD;
volatile int currentDebounceMs = DEFAULT_DEBOUNCE_MS;
volatile int currentDoubleBlinkWindowMs = DEFAULT_DOUBLE_BLINK_WINDOW_MS;

QueueHandle_t wsEventQueue;
QueueHandle_t firebaseQueue;

// Setup (Runs on Core 1 once at boot)

void setup() {
    Serial.begin(115200);
    Serial.println("Starting EchoGaze v" ECHOGAZE_VERSION "...");

    // Initialize NVS for Preferences and WiFi
    esp_err_t err = nvs_flash_init();
    if (err == ESP_ERR_NVS_NO_FREE_PAGES || err == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        nvs_flash_erase();
        nvs_flash_init();
    }

    // Initialize Queues
    wsEventQueue = xQueueCreate(10, sizeof(EventType));
    firebaseQueue = xQueueCreate(10, sizeof(EventType));

    // Initialize Hardware Subsystems
    setupFeedback();

    // Start Task Modules
    setupNetworkTask();  // Core 0: WiFi, WebSocket, WebServer
    setupFirebaseTask(); // Core 0: HTTPS Firebase Sync
    setupSensorTask();   // Core 1: Digital IR Sensor IR Sensor & Demodulation Button

    // Setup completes
}

void loop() {
    vTaskDelay(pdMS_TO_TICKS(1000));
}
