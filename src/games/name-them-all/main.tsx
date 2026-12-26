import { createRoot } from "react-dom/client";
import { openArena } from "../../shared/backdrop";
import { Shell } from "../../shared/Shell";
import approved from "./conditions.json";
import { NameThemAll } from "./NameThemAll";

openArena("wicket");
createRoot(document.getElementById("root")!).render(
  <Shell home="../">
    <NameThemAll conditions={approved} />
  </Shell>,
);
