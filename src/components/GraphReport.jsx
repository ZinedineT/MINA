import { useState, useEffect, useCallback } from "react";
import {
    Bar, Line, Pie, Doughnut, Scatter, Radar
} from "react-chartjs-2";
import {
    Chart as ChartJS,
    CategoryScale, LinearScale,
    BarElement, LineElement, PointElement,
    ArcElement, RadialLinearScale,
    Title, Tooltip, Legend,
} from "chart.js";
import { getVitalSignsForGraph } from "../services/api";

ChartJS.register(
    CategoryScale, LinearScale,
    BarElement, LineElement, PointElement,
    ArcElement, RadialLinearScale,
    Title, Tooltip, Legend
);

function GraphReport() {
    const [vitalSignsData, setVitalSignsData] = useState([]);
    const [sensor, setSensor] = useState("ppm");
    const [chartType, setChartType] = useState("line");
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

    const formatDate = (dateStr) => {
        if (!dateStr) return "";
        const date = new Date(dateStr);
        return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
    };

    const data = {
        labels: vitalSignsData.slice(0, 10).map((row) => formatDate(row.fechaHora)),
        datasets: chartType === "stacked" ? [
            {
                label: "Dióxido de Nitrógeno (ppm)",
                data: vitalSignsData.slice(0, 10).map((row) => row.ppm || 0),
                backgroundColor: "rgba(66, 133, 244, 0.6)",
                stack: "Stack 0",
            },
            {
                label: "Temperatura (°C)",
                data: vitalSignsData.slice(0, 10).map((row) => row.temperatura || 0),
                backgroundColor: "rgba(219, 68, 55, 0.6)",
                stack: "Stack 0",
            },
            {
                label: "Humedad (%)",
                data: vitalSignsData.slice(0, 10).map((row) => row.humedad || 0),
                backgroundColor: "rgba(244, 180, 0, 0.6)",
                stack: "Stack 0",
            },
        ] : [
            {
                label: `${sensor.charAt(0).toUpperCase() + sensor.slice(1).replace("ppm", "Dióxido de Nitrógeno")} (${{ ppm: "ppm", temperatura: "°C", humedad: "%" }[sensor] || ""})`,
                data: chartType === "scatter"
                    ? vitalSignsData.slice(0, 10).map((row, i) => ({ x: i, y: row[sensor] || 0 }))
                    : vitalSignsData.slice(0, 10).map((row) => row[sensor] || 0),
                borderColor: chartType === "pie" || chartType === "doughnut"
                    ? ["#4285f4", "#34c759", "#fbbc05", "#ea4335", "#00c4b4", "#ff6d01", "#46bdc6", "#7d3c98", "#ff5252", "#4caf50"]
                    : "#4285f4",
                backgroundColor: chartType === "pie" || chartType === "doughnut"
                    ? ["#4285f480", "#34c75980", "#fbbc0580", "#ea433580", "#00c4b480", "#ff6d0180", "#46bdc680", "#7d3c9880", "#ff525280", "#4caf5080"]
                    : chartType === "area" || chartType === "stacked"
                        ? "rgba(66, 133, 244, 0.4)"
                        : "rgba(66, 133, 244, 0.2)",
                fill: chartType === "area" || chartType === "line" || chartType === "stacked",
                tension: chartType === "area" || chartType === "line" ? 0.4 : 0,
                borderWidth: 2,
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
                    label: (context) => {
                        const value = context.parsed.y != null ? context.parsed.y : 0;
                        return `${context.dataset.label}: ${value.toFixed(2)} ${{ ppm: "ppm", temperatura: "°C", humedad: "%" }[sensor] || ""}`;
                    },
                },
            },
            title: {
                display: true,
                text: `Gráfico de ${sensor.charAt(0).toUpperCase() + sensor.slice(1).replace("ppm", "Dióxido de Nitrógeno")}`,
                color: "#1f2937",
                font: { size: 18, weight: "bold" },
                padding: { top: 10, bottom: 30 },
            },
        },
        animation: { duration: 1500, easing: "easeOutQuart" },
        scales: chartType === "pie" || chartType === "doughnut"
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
                        title: {
                            display: true,
                            text: `Valor (${{ ppm: "ppm", temperatura: "°C", humedad: "%" }[sensor] || ""})`,
                            color: "#1f2937"
                        },
                        grid: { color: "rgba(0, 0, 0, 0.1)" },
                        ticks: { color: "#1f2937" },
                    },
                    x: {
                        title: { display: true, text: "Fecha", color: "#1f2937" },
                        grid: { display: false },
                        ticks: { color: "#1f2937", maxRotation: 45, minRotation: 45 },
                    },
                },
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Reporte Gráfico de Sensores</h2>
            <div className="flex flex-wrap gap-4 mb-6">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sensor:</label>
                    <select
                        value={sensor}
                        onChange={(e) => setSensor(e.target.value)}
                        className="p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                        <option value="ppm">Dióxido de Nitrógeno</option>
                        <option value="temperatura">Temperatura</option>
                        <option value="humedad">Humedad</option>
                    </select>
                </div>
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
                        <option value="stacked">Área Apilada</option>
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
                {chartType === "bar" && <Bar data={data} options={options} />}
                {chartType === "line" && <Line data={data} options={options} />}
                {chartType === "pie" && <Pie data={data} options={options} />}
                {chartType === "doughnut" && <Doughnut data={data} options={options} />}
                {chartType === "scatter" && <Scatter data={data} options={options} />}
                {chartType === "radar" && <Radar data={data} options={options} />}
                {chartType === "area" && <Line data={data} options={options} />}
                {chartType === "stacked" && <Bar data={data} options={options} />}
            </div>
        </div>
    );
}

export default GraphReport;
