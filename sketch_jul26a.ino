#include <WiFi.h>
#include <HTTPClient.h>
#include <DHT.h>

#define DHTPIN 27
#define DHTTYPE DHT11
#define MQ135_PIN 34
#define LED_PIN 25

const char* ssid = "IanZ";
const char* password = "ellanoteama78";
const char* serverUrl = "https://api-node-page-mina.onrender.com/api/sensores";

DHT dht(DHTPIN, DHTTYPE);
bool ledEncendido = false;

void setup() {
  Serial.begin(115200);
  pinMode(MQ135_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  dht.begin();

  WiFi.begin(ssid, password);
  Serial.print("Conectando a WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println(" conectado.");
}

void loop() {
  float humedad = dht.readHumidity();
  float temperatura = dht.readTemperature();
  int adc = analogRead(MQ135_PIN);

  float ppm = map(adc, 0, 4095, 0, 100);

  if (isnan(temperatura) || isnan(humedad)) {
    Serial.println("Error leyendo el sensor DHT11");
    return;
  }

  String estado = "Buena";
  if (ppm > 10 && ppm <= 30) estado = "Moderada";
  else if (ppm > 30) estado = "Mala";

  if (ppm > 5) {
    digitalWrite(LED_PIN, HIGH);
    ledEncendido = true;
  } else {
    digitalWrite(LED_PIN, LOW);
    ledEncendido = false;
  }

  Serial.println("=====================================");
  Serial.printf("Temperatura: %.2f °C\n", temperatura);
  Serial.printf("Humedad: %.2f %%\n", humedad);
  Serial.printf("MQ135 ppm: %.2f\n", ppm);
  Serial.printf("Estado: %s\n", estado.c_str());
  Serial.println("=====================================");

  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    String payload = "{";
    payload += "\"fechaHora\":\"" + String(__DATE__) + " " + String(__TIME__) + "\",";
    payload += "\"temperatura\":" + String(temperatura, 2) + ",";
    payload += "\"humedad\":" + String(humedad, 2) + ",";
    payload += "\"ppm\":" + String(ppm, 2) + ",";
    payload += "\"estado\":\"" + estado + "\"";
    payload += "}";

    int httpResponseCode = http.POST(payload);
    if (httpResponseCode > 0) {
      Serial.printf("Datos enviados ✔️ Código: %d\n", httpResponseCode);
    } else {
      Serial.print("Error al enviar ❌: ");
      Serial.println(http.errorToString(httpResponseCode).c_str());
    }
    http.end();
  }

  delay(5000);
}