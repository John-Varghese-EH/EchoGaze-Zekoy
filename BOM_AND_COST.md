# Bill of Materials (BOM) & Cost Breakdown

One of the core value propositions of **EchoGaze** is its radical affordability. Traditional eye-tracking communication devices (like Tobii Dynavox) cost upwards of **$5,000 (₹4,00,000)**. 

EchoGaze achieves the exact same communication outcome for **under $12 (₹950)**, making it feasible for mass deployment in public hospitals and developing nations.

## Hardware Cost Breakdown

| Component | Specification | Purpose | Cost (INR) | Cost (USD) |
|-----------|---------------|---------|------------|------------|
| **Microcontroller** | ESP32-WROOM-32 Development Board | Core processing, WiFi, WebSockets, Debouncing | ₹350 | $4.20 |
| **Sensor** | TCRT5000 IR Reflective Optical Sensor | Eye-blink detection (Infrared emitter/receiver) | ₹40 | $0.50 |
| **Audio Feedback** | 5V Active Piezo Buzzer | Auditory confirmation of blinks and SOS alarms | ₹25 | $0.30 |
| **Resistors** | 100Ω and 10kΩ | IR LED current limiting and photodiode pull-up | ₹5 | $0.05 |
| **Frame** | Generic Spectacle Frame | Mounting the sensor directly in front of the eye | ₹150 | $1.80 |
| **Power** | 5V 1A USB Adapter & Micro-USB Cable | Continuous power for ICU bedside usage | ₹250 | $3.00 |
| **Wiring** | Jumper Wires / Custom PCB routing | Connecting components | ₹100 | $1.20 |
| **Misc.** | 3D Printed housing (optional) | Enclosing the ESP32 for safety | ₹30 | $0.35 |

---

### **Total Estimated Prototype Cost: ₹950 ($11.40)**

## Manufacturing at Scale (Feasibility)
When moving from prototype to production (quantities > 5,000 units):
- By fabricating a custom PCB utilizing a bare ESP32-WROOM-32E module rather than a full development board, the microcontroller cost drops from ₹350 to **₹180**.
- Bulk sourcing of TCRT5000 sensors drops the cost to **₹15**.
- **Estimated Unit Cost at Scale**: **< ₹500 ($6.00)**

This exponential reduction in cost proves that EchoGaze is highly feasible for government healthcare programs (e.g., Ayushman Bharat) to distribute universally to paralyzed patients.
