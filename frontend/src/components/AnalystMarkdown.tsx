import type { ElementContent } from "hast";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const numeric = /^[+−-]?(?:₹\s*)?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:\s*(?:%|pp|days?))?$/i;
const signedChange = /^[+−-]\d+(?:\.\d+)?\s*pp$/i;

function textContent(node: ElementContent): string {
  if (node.type === "text") return node.value;
  return node.type === "element" ? node.children.map(textContent).join("") : "";
}

const components: Components = {
  table: ({ node: _node, ...props }) => (
    <div className="analyst-table-scroll" role="region" aria-label="Analyst data table" tabIndex={0}>
      <table {...props} />
    </div>
  ),
  th: ({ node: _node, ...props }) => <th scope="col" {...props} />,
  td: ({ node, ...props }) => {
    const value = node?.children.map(textContent).join("").trim() ?? "";
    const direction = signedChange.test(value) ? value.startsWith("+") ? "gain" : "loss" : undefined;
    return <td {...props} data-numeric={numeric.test(value) || undefined} data-direction={direction} />;
  },
  h1: ({ node: _node, ...props }) => <h4 {...props} />,
  h2: ({ node: _node, ...props }) => <h4 {...props} />,
  h3: ({ node: _node, ...props }) => <h5 {...props} />,
  h4: ({ node: _node, ...props }) => <h6 {...props} />,
  pre: ({ node: _node, ...props }) => <pre tabIndex={0} aria-label="Code block" {...props} />,
};

export default function AnalystMarkdown({ answer }: { answer: string }) {
  return (
    <div className="analyst-markdown">
      <Markdown remarkPlugins={[remarkGfm]} components={components} skipHtml disallowedElements={["img", "input"]}>
        {answer}
      </Markdown>
    </div>
  );
}
