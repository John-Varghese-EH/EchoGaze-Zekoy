# EchoGaze

> *Your gaze, echoed to those who care.*

**Repository:** [John-Varghese-EH/EchoGaze-Zekoy](https://github.com/John-Varghese-EH/EchoGaze-Zekoy)

---

## What is EchoGaze?

**EchoGaze** is an open-source Augmentative and Alternative Communication (AAC) platform designed for individuals suffering from severe motor impairments, such as Amyotrophic Lateral Sclerosis (ALS) or Locked-In Syndrome (LIS). Built around an ESP32 microcontroller and a simple infrared sensor, EchoGaze enables hands-free communication via intentional eye blinks or micro-movements.

Current medical-grade eye-tracking devices cost upwards of ₹8,00,000 and require complex daily calibration. EchoGaze drastically lowers the financial barrier, bringing the total component cost down to just ₹500, making real-time assistive communication accessible to everyone.

---

## Key Design Principles

### 1. Presentation
- **Intuitive UI/UX:** The Caregiver Dashboard and landing page are designed to be modern, accessible, and fast, featuring dynamic rendering to ensure a smooth, lag-free experience without blocking loading screens.
- **Clear Communication:** The problem, solution, and business model are clearly articulated across the website and documentation.

### 2. Feasibility
- **Low-Cost Hardware:** Built entirely with widely available, off-the-shelf components (ESP32, TCRT5000 IR sensor). The total cost of goods sold (COGS) is under ₹500.
- **Easy Assembly:** Can be easily assembled on a basic breadboard or custom PCB, making it highly feasible for mass production or DIY assembly by NGOs.

### 3. Scalability
- **Cloud Infrastructure:** The web dashboard is hosted on Vercel and backed by Firebase Realtime Database, allowing it to scale effortlessly to thousands of concurrent users.
- **Local Independence:** Core communication features operate completely offline on the local hardware via an ESP32-hosted WebSockets server, ensuring it works in remote or resource-constrained areas without internet.

### 4. Technical Implementation
- **Hardware Integration:** Custom C++ firmware handles ambient noise demodulation and debouncing to isolate valid blinks.
- **Safety First:** Includes a hardware-level SOS trigger that bypasses software logic to sound an immediate local alarm and send a red alert to the Caregiver Dashboard.
- **Full Stack Solution:** A complete ecosystem spanning from embedded C++ firmware to a responsive Next.js React frontend.

### 5. Adaptability
- **Flexible Mounting:** The non-invasive sensor requires zero skin contact and can be mounted on eyeglasses to detect blinks, or near any functional limb (like a finger or toe) to detect micro-movements.
- **Adjustable Sensitivity:** The firmware can be calibrated for different patients' motor capabilities, adapting to their specific needs as their condition changes.

---

## System Architecture

![EchoGaze Hardware and Network Architecture](docs/echogaze-architecture.png)

```
+----------------+      +---------------------+      +----------------+
| Patient Blink  | ---> | IR Sensor           | ---> | ESP32          |
| (Eye Gesture)  |      | or any input Sensor |      | Microcontroller|
+----------------+      +---------------------+      +-------+--------+
                                                          |
                                                          v
+----------------+      +---------------------+      +---------------+
| Caregiver      | <--- | Firebase            | <--- | Patient UI    |
| Dashboard      |      | Realtime DB         |      | (Local SPA)   |
+----------------+      +---------------------+      +---------------+
```

### Detailed Flow
`Patient Gesture -> IR Sensor -> ESP32 -> Patient UI -> Firebase -> Caregiver Dashboard`

1. **Detection**: The patient makes an intentional movement, altering the light reflection on the IR photodiode.
2. **Processing**: The ESP32 executes debouncing algorithms to isolate valid movements.
3. **Local Action**: A WebSocket event is dispatched to the offline Patient UI, selecting the active carousel card and triggering speech synthesis.
4. **Cloud Notification**: The selection payload is synchronized to Firebase Realtime Database and displayed instantly on the remote Caregiver Dashboard.

---

## Hardware Requirements

To assemble an EchoGaze hardware unit, the following components are required:

- **ESP32 Development Board** (Dual-Core Microcontroller)
- **TCRT5000 IR Reflective Optical Sensor Module**
- **Resistors**: 100Ω (IR LED emitter circuit) and 5kΩ (Photodiode receiver circuit)
- **Piezo Buzzer** (Audio feedback signal)
- **Spectacle Frame** (For adjustable and stable sensor positioning)
- **Connecting Wires & Breadboard / Custom PCB**

---

## Getting Started

### 1. Firmware Setup (ESP32)

The firmware is built using **PlatformIO** (recommended) or the Arduino IDE.

```bash
# Navigate to the firmware folder
cd firmware

# Build firmware using PlatformIO CLI
pio run

# Upload firmware to connected ESP32 board
pio run --target upload

# Upload SPIFFS web assets to ESP32 flash memory
pio run --target uploadfs
```

### 2. Website Setup (Caregiver Dashboard)

The caregiver dashboard is built using standard web technologies and Firebase.

```bash
# Navigate to the website directory
cd website

# Install dependencies
npm install

# Start local development server
npm run dev
```

---

## License

This project is licensed under the **GPL-3.0 License**. See the `LICENSE` file for full terms and conditions.
