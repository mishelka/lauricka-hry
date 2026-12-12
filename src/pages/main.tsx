import { createRoot } from "react-dom/client";
import { PrototypeApp } from "./PrototypeApp";
import "../components/glass/gallery/preview.scss";

const root = document.getElementById("root");
if (root) createRoot(root).render(<PrototypeApp />);
