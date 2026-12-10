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
    root.replaceChildren(styles, workspace);
    const controller = new AbortController();
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = "Loading personnel profiles…";
    workspace.replaceChildren(status);
    let dispose;
    createPersonnelReferenceStorage(controller.signal).then((storage) => {
      if (controller.signal.aborted) return;
      workspace.replaceChildren(template.content);
      dispose = mountPersonnelReference(root, storage);
    }).catch((failure) => {
      if (controller.signal.aborted) return;
      status.setAttribute("role", "alert");
      status.textContent = failure.message;
      workspace.replaceChildren(status);
    });

    return () => {
      controller.abort();
      dispose?.();
      root.replaceChildren();
    };
  }, [hospitalId]);

  return <div ref={host} aria-label="Personnel Profile workspace" />;
}
