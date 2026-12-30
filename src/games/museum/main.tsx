import { createRoot } from "react-dom/client";
import "@fontsource/karla/latin-400.css";
import "@fontsource/karla/latin-700.css";
import "@fontsource/rokkitt/latin-700.css";
import "@fontsource/rokkitt/latin-800.css";
import approved from "../quiz/questions.json";
import "./tables.css";
import "./museum.css";
import { Museum } from "./Museum";
import { Rescue } from "./Pause";

createRoot(document.getElementById("root")!).render(<Rescue><Museum questions={approved} /></Rescue>);
