import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

const isBlank = (n: Root["children"][number]) => n.type === "text" && !n.value.trim();

/** Turns a paragraph holding only an image into <figure><img><figcaption>title ?? alt</figcaption></figure>. */
export function rehypeFigure() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "p" || !parent || index === undefined) return;
      const kids = node.children.filter((c) => !isBlank(c));
      if (kids.length !== 1) return;
      const img = kids[0];
      if (img.type !== "element" || img.tagName !== "img") return;
      const caption = String(img.properties.title ?? img.properties.alt ?? "").trim();
      const children: Element["children"] = [img];
      if (caption) children.push({ type: "element", tagName: "figcaption", properties: {}, children: [{ type: "text", value: caption }] });
      parent.children[index] = { type: "element", tagName: "figure", properties: {}, children };
    });
  };
}
