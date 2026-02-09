const CodeBlock: React.FC<{ code: string }> = ({ code }) => {
	return (
		<pre className="mt-2 w-[320px] overflow-x-auto rounded-md bg-code p-4 text-code-foreground">
			<code>{code}</code>
		</pre>
	);
};

export { CodeBlock };
