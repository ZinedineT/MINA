import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { getVitalSignsForGraph } from "../services/api";

function ThreeDReport() {
    const [loading, setLoading] = useState(false);
    const [fechaInicio, setFechaInicio] = useState("");
    const [fechaFin, setFechaFin] = useState("");
    const mountRef = useRef(null);

    useEffect(() => {
        let scene, camera, renderer, controls;
        let points;

        const init = async () => {
            // Configurar escena
            scene = new THREE.Scene();
            scene.background = new THREE.Color(0xf3f4f6);

            // Configurar cámara
            camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
            camera.position.set(50, 50, 100);

            // Configurar renderizador
            renderer = new THREE.WebGLRenderer({ antialias: true });
            renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
            mountRef.current.appendChild(renderer.domElement);

            // Controles de órbita
            controls = new OrbitControls(camera, renderer.domElement);
            controls.enableDamping = true;
            controls.dampingFactor = 0.05;

            // Ejes
            const axesHelper = new THREE.AxesHelper(50);
            scene.add(axesHelper);

            // Cargar datos
            setLoading(true);
            try {
                const response = await getVitalSignsForGraph(fechaInicio, fechaFin);
                if (response.data.estado === "ok") {
                    const validData = response.data.datos.filter(
                        (row) => row.ppm != null && row.temperatura != null && row.humedad != null
                    );

                    // Normalizar datos
                    const tempValues = validData.map((row) => row.temperatura);
                    const humValues = validData.map((row) => row.humedad);
                    const ppmValues = validData.map((row) => row.ppm);
                    const tempMin = Math.min(...tempValues), tempMax = Math.max(...tempValues);
                    const humMin = Math.min(...humValues), humMax = Math.max(...humValues);
                    const ppmMin = Math.min(...ppmValues), ppmMax = Math.max(...ppmValues);

                    // Crear puntos
                    const positions = [];
                    const colors = [];
                    validData.forEach((row) => {
                        const x = ((row.temperatura - tempMin) / (tempMax - tempMin)) * 50 - 25;
                        const y = ((row.humedad - humMin) / (humMax - humMin)) * 50 - 25;
                        const z = ((row.ppm - ppmMin) / (ppmMax - ppmMin)) * 50 - 25;
                        positions.push(x, y, z);

                        const color = new THREE.Color();
                        const hue = (1 - (row.ppm - ppmMin) / (ppmMax - ppmMin)) * 0.33; // Verde (bajo) a rojo (alto)
                        color.setHSL(hue, 0.6, 0.5);
                        colors.push(color.r, color.g, color.b);
                    });

                    const geometry = new THREE.BufferGeometry();
                    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
                    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));

                    const material = new THREE.PointsMaterial({
                        size: 2,
                        vertexColors: true,
                        sizeAttenuation: true,
                    });

                    points = new THREE.Points(geometry, material);
                    scene.add(points);
                }
            } catch (error) {
                alert("Error al cargar datos: " + error.message);
            } finally {
                setLoading(false);
            }

            // Animación
            const animate = () => {
                requestAnimationFrame(animate);
                controls.update();
                renderer.render(scene, camera);
            };
            animate();

            // Manejar redimensionamiento
            const handleResize = () => {
                camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
            };
            window.addEventListener("resize", handleResize);

            return () => {
                window.removeEventListener("resize", handleResize);
                mountRef.current.removeChild(renderer.domElement);
            };
        };

        init();
    }, [fechaInicio, fechaFin]);

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Visualización 3D de Sensores</h2>
            <div className="flex flex-wrap gap-4 mb-6">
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
                    onClick={() => setFechaInicio("") || setFechaFin("")}
                    className="self-end p-3 bg-red-600 text-white rounded-md hover:bg-red-700 transition-transform transform hover:scale-105"
                >
                    Limpiar Filtro
                </button>
            </div>
            {loading && <div className="text-gray-600 mb-4">Cargando visualización 3D...</div>}
            <div
                ref={mountRef}
                className="w-full h-[600px] bg-gray-100 rounded-lg overflow-hidden"
            ></div>
            <p className="mt-4 text-sm text-gray-600">
                Usa el mouse para rotar, desplazar y hacer zoom. Ejes: X (Temperatura), Y (Humedad), Z (PPM). Colores: Verde (bajo PPM), Rojo (alto PPM).
            </p>
        </div>
    );
}

export default ThreeDReport;