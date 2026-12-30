import { createRoot } from "react-dom/client";
import { Shell } from "../../shared/Shell";
import { ArrangeInOrder } from "./ArrangeInOrder";

createRoot(document.getElementById("root")!).render(
  <Shell home="../">
    <ArrangeInOrder />
  </Shell>,
);
