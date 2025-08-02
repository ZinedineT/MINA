import { useState, useEffect, useCallback } from "react";
import { Bar, Line, Pie, Doughnut, Scatter, Radar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { getVitalSignsForGraph } from "../services/api";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend
);

function Mediana() {
  const [vitalSignsData, setVitalSignsData] = useState([]);
  const [chartType, setChartType] = useState("bar");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!fechaInicio || !fechaFin) return;

    if (new Date(fechaFin) < new Date(fechaInicio)) {
      alert("La fecha final no puede ser menor que la fecha de inicio.");
      return;
    }

    setLoading(true);
    try {
      const response = await getVitalSignsForGraph(fechaInicio, fechaFin);
      if (response.data.estado === "ok") {
        const validData = response.data.datos.filter(
          (row) => row.ppm != null && row.temperatura != null && row.humedad != null
        );
        setVitalSignsData(validData);
      } else {
        alert("Error al obtener datos: " + response.data.mensaje);
      }
    } catch (error) {
      alert("Error de conexión: " + error.message);
    } finally {
      setLoading(false);
    }
  }, [fechaInicio, fechaFin]);

  useEffect(() => {
    if (fechaInicio && fechaFin) {
      fetchData();
    }
  }, [fetchData, fechaInicio, fechaFin]);

  // Calcular la mediana para cada variable
  const calculateMedian = (data, key) => {
    const values = data.map((row) => row[key]).filter((val) => val != null).sort((a, b) => a - b);
    const mid = Math.floor(values.length / 2);
    return values.length % 2 !== 0 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
  };

  const medianData = {
    labels: ["Dióxido de Nitrógeno (ppm)", "Temperatura (°C)", "Humedad (%)"],
    datasets:
      chartType === "stacked"
        ? [
          {
            label: "Dióxido de Nitrógeno (ppm)",
            data: [calculateMedian(vitalSignsData, "ppm")],
            backgroundColor: "#4285f4",
            stack: "Stack 0",
          },
          {
            label: "Temperatura (°C)",
            data: [calculateMedian(vitalSignsData, "temperatura")],
            backgroundColor: "#db4437",
            stack: "Stack 0",
          },
          {
            label: "Humedad (%)",
            data: [calculateMedian(vitalSignsData, "humedad")],
            backgroundColor: "#f4b400",
            stack: "Stack 0",
          },
        ]
        : [
          {
            label: "Mediana",
            data:
              chartType === "scatter"
                ? [
                  { x: 0, y: calculateMedian(vitalSignsData, "ppm") },
                  { x: 1, y: calculateMedian(vitalSignsData, "temperatura") },
                  { x: 2, y: calculateMedian(vitalSignsData, "humedad") },
                ]
                : [
                  calculateMedian(vitalSignsData, "ppm"),
                  calculateMedian(vitalSignsData, "temperatura"),
                  calculateMedian(vitalSignsData, "humedad"),
                ],
            backgroundColor:
              chartType === "pie" || chartType === "doughnut"
                ? ["#4285f480", "#db443780", "#f4b40080"]
                : chartType === "area" || chartType === "stacked"
                  ? "rgba(66, 133, 244, 0.4)"
                  : ["#4285f4", "#db4437", "#f4b400"],
            borderColor:
              chartType === "pie" || chartType === "doughnut"
                ? ["#4285f4", "#db4437", "#f4b400"]
                : "#4285f4",
            borderWidth: 2,
            fill: chartType === "area" || chartType === "line",
            tension: chartType === "area" || chartType === "line" ? 0.4 : 0,
            pointRadius: chartType === "pie" || chartType === "doughnut" || chartType === "radar" ? 0 : 5,
            pointHoverRadius: chartType === "pie" || chartType === "doughnut" || chartType === "radar" ? 0 : 8,
          },
        ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        display: true,
        position: chartType === "pie" || chartType === "doughnut" ? "top" : "bottom",
        labels: { color: "#1f2937", font: { size: 14 } },
      },
      tooltip: {
        backgroundColor: "rgba(31, 41, 55, 0.8)",
        titleColor: "#ffffff",
        bodyColor: "#ffffff",
        callbacks: {
          label: (context) =>
            `${context.dataset.label}: ${context.parsed.y?.toFixed(2) || context.parsed.toFixed(2)} ${context.dataIndex === 0 ? "ppm" : context.dataIndex === 1 ? "°C" : "%"
            }`,
        },
      },
      title: {
        display: true,
        text: "Mediana de Datos de Sensores",
        color: "#1f2937",
        font: { size: 18, weight: "bold" },
        padding: { top: 10, bottom: 30 },
      },
    },
    animation: { duration: 1500, easing: "easeOutQuart" },
    scales:
      chartType === "pie" || chartType === "doughnut"
        ? {}
        : chartType === "radar"
          ? {
            r: {
              beginAtZero: true,
              ticks: { color: "#1f2937" },
              pointLabels: { color: "#1f2937", font: { size: 12 } },
              grid: { color: "rgba(0, 0, 0, 0.1)" },
            },
          }
          : {
            y: {
              beginAtZero: true,
              title: { display: true, text: "Valor", color: "#1f2937" },
              grid: { color: "rgba(0, 0, 0, 0.1)" },
              ticks: { color: "#1f2937" },
            },
            x: {
              title: { display: true, text: "Variable", color: "#1f2937" },
              grid: { display: false },
              ticks: { color: "#1f2937", maxRotation: 45, minRotation: 45 },
            },
          },
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-900 mb-6">Mediana de Sensores</h2>
      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Gráfico:</label>
          <select
            value={chartType}
            onChange={(e) => setChartType(e.target.value)}
            className="p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="line">Línea</option>
            <option value="bar">Barras</option>
            <option value="pie">Circular (Pie)</option>
            <option value="doughnut">Doughnut</option>
            <option value="scatter">Dispersión</option>
            <option value="radar">Radar</option>
            <option value="area">Área</option>
            <option value="stacked">Barras Apiladas</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Inicio:</label>
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Fin:</label>
          <input
            type="date"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
            className="p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <button
          onClick={fetchData}
          disabled={!fechaInicio || !fechaFin}
          className="self-end p-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Filtrar
        </button>
      </div>
      {loading && <div className="text-gray-600 mb-4">Cargando datos...</div>}
      <div className="bg-gray-50 p-6 rounded-lg shadow-inner animate-fade-in">
        {chartType === "bar" && <Bar data={medianData} options={options} />}
        {chartType === "line" && <Line data={medianData} options={options} />}
        {chartType === "pie" && <Pie data={medianData} options={options} />}
        {chartType === "doughnut" && <Doughnut data={medianData} options={options} />}
        {chartType === "scatter" && <Scatter data={medianData} options={options} />}
        {chartType === "radar" && <Radar data={medianData} options={options} />}
        {chartType === "area" && <Line data={medianData} options={options} />}
        {chartType === "stacked" && <Bar data={medianData} options={options} />}
      </div>
    </div>
  );
}

export default Mediana;