import { useLayoutEffect, useRef } from "react";
import { createPersonnelReferenceStorage } from "../../../services/staffService";
import { mountPersonnelReference } from "./personnelReferenceController";
import markup from "./personnelReference.html?raw";
import stylesheet from "./personnelReference.css?inline";

export default function PersonnelProfile({ hospitalId }) {
  const host = useRef(null);

  useLayoutEffect(() => {
    const element = host.current;
    const root = element.shadowRoot ?? element.attachShadow({ mode: "open" });
    const styles = document.createElement("style");
    styles.textContent = stylesheet;
    const workspace = document.createElement("div");
    workspace.className = "personnel-reference";

    // This is the application's bundled, static reference template. The
    // controller renders profile values into this isolated DOM subtree.
    const template = document.createElement("template");
    template.innerHTML = markup;
    workspace.append(template.content);
    root.replaceChildren(styles, workspace);
    const dispose = mountPersonnelReference(root, createPersonnelReferenceStorage(hospitalId));

    return () => {
      dispose();
      root.replaceChildren();
    };
  }, [hospitalId]);

  return <div ref={host} aria-label="Personnel Profile workspace" />;
}
