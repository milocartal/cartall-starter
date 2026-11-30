/**
 * A component that displays formatted code in a styled code block.
 *
 * @param props - The component props
 * @param props.code - The code string to be displayed in the code block
 *
 * @returns A pre-formatted code block with syntax styling
 *
 * @example
 * ```tsx
 * <CodeBlock code="const greeting = 'Hello, World!';" />
 * ```
 */
const CodeBlock: React.FC<{ code: string }> = ({ code }) => {
  return (
    <pre className="bg-code text-code-foreground mt-2 w-[320px] overflow-x-auto rounded-md p-4">
      <code>{code}</code>
    </pre>
  );
};

export { CodeBlock };
