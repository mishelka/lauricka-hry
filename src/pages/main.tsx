import { prepareLocalWordsDemo } from "../features/prototype/localWordsDemo";
import { createRoot } from "react-dom/client";
import { PrototypeApp } from "./PrototypeApp";
import "../components/glass/gallery/preview.scss";

const root = document.getElementById("root");
prepareLocalWordsDemo();
if (root) createRoot(root).render(<PrototypeApp />);
