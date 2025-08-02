import { useState } from "react";
import { getSensorData } from "../services/api";
import * as XLSX from "xlsx";

function DataReport() {
    const [fechaInicio, setFechaInicio] = useState("");
    const [fechaFin, setFechaFin] = useState("");
    const [sensorData, setSensorData] = useState([]);
    const [currentFechaInicio, setCurrentFechaInicio] = useState(null);
    const [currentFechaFin, setCurrentFechaFin] = useState(null);
    const [loading, setLoading] = useState(false);

    const formatDateTimeToDisplay = (dateStr) => {
        if (!dateStr || dateStr === "N/A") return "N/A";
        const date = new Date(dateStr);
        const day = String(date.getDate()).padStart(2, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");
        const seconds = String(date.getSeconds()).padStart(2, "0");
        return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
    };

    const fetchSensorData = async () => {
        if (!fechaInicio || !fechaFin) {
            alert("Debes seleccionar ambas fechas para aplicar el filtro");
            return;
        }

        const startDate = new Date(fechaInicio);
        const endDate = new Date(fechaFin);
        if (startDate > endDate) {
            alert("La fecha de inicio no puede ser mayor que la fecha de fin");
            return;
        }

        setLoading(true);
        try {
            const response = await getSensorData(fechaInicio, fechaFin);
            if (response.data.estado === "ok") {
                setSensorData(response.data.datos);
                setCurrentFechaInicio(response.data.meta.fecha_inicio);
                setCurrentFechaFin(response.data.meta.fecha_fin);
            } else {
                alert("Error al obtener datos: " + response.data.mensaje);
            }
        } catch (error) {
            alert("Error de conexión: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    const clearFilter = () => {
        setFechaInicio("");
        setFechaFin("");
        setSensorData([]);
        setCurrentFechaInicio(null);
        setCurrentFechaFin(null);
    };

    const exportToExcel = () => {
        if (sensorData.length === 0) {
            alert("No hay datos para exportar");
            return;
        }

        const wsData = sensorData.map((row) => ({
            ID: row._id,
            "Dióxido de Nitrógeno": row.ppm,
            Temperatura: row.temperatura,
            Humedad: row.humedad,
            Estado: row.estado,
            "Fecha y Hora": formatDateTimeToDisplay(row.fechaHora),
        }));

        const ws = XLSX.utils.json_to_sheet(wsData);
        const title =
            currentFechaInicio !== "N/A" && currentFechaFin !== "N/A"
                ? `Reporte de Sensores del ${formatDateTimeToDisplay(currentFechaInicio)} al ${formatDateTimeToDisplay(
                    currentFechaFin
                )}`
                : "Reporte de Sensores - Todos los Datos";
        XLSX.utils.sheet_add_aoa(ws, [[title]], { origin: "A1" });

        const colWidths = [
            { wch: 25 },
            { wch: 20 },
            { wch: 15 },
            { wch: 15 },
            { wch: 15 },
            { wch: 20 },
        ];
        ws["!cols"] = colWidths;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Reporte Sensores");

        const fileName =
            currentFechaInicio !== "N/A" && currentFechaFin !== "N/A"
                ? `reporte_sensores_${currentFechaInicio.replace(/-/g, "")}_${currentFechaFin.replace(/-/g, "")}.xlsx`
                : "reporte_sensores_todos.xlsx";

        XLSX.writeFile(wb, fileName);
    };

    return (
        <div className="bg-white p-5 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-5">Reporte de Datos (Sensores Ambientales)</h2>

            <div className="flex items-center gap-4 mb-5 flex-wrap">
                <div>
                    <label className="block text-sm text-gray-600 mb-1">Fecha Inicio:</label>
                    <input
                        type="date"
                        value={fechaInicio}
                        onChange={(e) => setFechaInicio(e.target.value)}
                        className="p-2 border border-gray-300 rounded-md text-base outline-none focus:border-blue-500 transition"
                    />
                </div>
                <div>
                    <label className="block text-sm text-gray-600 mb-1">Fecha Fin:</label>
                    <input
                        type="date"
                        value={fechaFin}
                        onChange={(e) => setFechaFin(e.target.value)}
                        className="p-2 border border-gray-300 rounded-md text-base outline-none focus:border-blue-500 transition"
                    />
                </div>
                <button
                    onClick={fetchSensorData}
                    className="p-3 bg-blue-500 text-white rounded-md text-base cursor-pointer hover:bg-blue-600 transform hover:scale-105 transition"
                >
                    Filtrar
                </button>
                <button
                    onClick={clearFilter}
                    className="p-3 bg-red-500 text-white rounded-md text-base cursor-pointer hover:bg-red-600 transform hover:scale-105 transition"
                >
                    Limpiar Filtro
                </button>
            </div>

            {currentFechaInicio && currentFechaFin ? (
                <div className="text-sm text-gray-800 font-bold mb-2">
                    Mostrando datos del {formatDateTimeToDisplay(currentFechaInicio)} al{" "}
                    {formatDateTimeToDisplay(currentFechaFin)} ({sensorData.length} registros)
                </div>
            ) : (
                <div className="text-sm text-gray-500 mb-2">
                    Usa el filtro de fechas para visualizar datos.
                </div>
            )}

            {loading && <div className="text-sm text-gray-600 mb-2">Cargando datos...</div>}

            <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-blue-500 text-white sticky top-0 z-10">
                            <th className="p-3 text-left">ID</th>
                            <th className="p-3 text-left">Dióxido de Nitrógeno</th>
                            <th className="p-3 text-left">Temperatura</th>
                            <th className="p-3 text-left">Humedad</th>
                            <th className="p-3 text-left">Estado</th>
                            <th className="p-3 text-left">Fecha y Hora</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sensorData.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="p-3 text-center">
                                    {currentFechaInicio
                                        ? "No se encontraron datos en el rango seleccionado"
                                        : "No hay datos disponibles"}
                                </td>
                            </tr>
                        ) : (
                            sensorData.map((row) => (
                                <tr key={row._id} className="border-b hover:bg-gray-50 transition">
                                    <td className="p-3">{row._id}</td>
                                    <td className="p-3">{row.ppm}</td>
                                    <td className="p-3">{row.temperatura}</td>
                                    <td className="p-3">{row.humedad}</td>
                                    <td className="p-3">{row.estado}</td>
                                    <td className="p-3">{formatDateTimeToDisplay(row.fechaHora)}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="mt-5 flex gap-2 flex-wrap">
                <button
                    onClick={exportToExcel}
                    className="p-3 bg-blue-500 text-white rounded-md text-base cursor-pointer hover:bg-blue-600 transform hover:scale-105 transition"
                >
                    Exportar a Excel
                </button>
            </div>
        </div>
    );
}

export default DataReport;
