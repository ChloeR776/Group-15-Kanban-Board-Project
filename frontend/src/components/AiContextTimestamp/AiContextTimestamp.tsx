type AiContextTimestampProps = {
    updatedAt: string | null | undefined;
};

// The server sends UTC without a zone suffix; add one so the browser converts to local time.
function parseServerTime(value: string): Date {
    return new Date(/(Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}Z`);
}

function AiContextTimestamp({ updatedAt }: AiContextTimestampProps) {
    if (!updatedAt) {
        return null;
    }
    const date = parseServerTime(updatedAt);
    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return (
        <p className="ai-context-timestamp">
            AI context updated{" "}
            <time dateTime={date.toISOString()}>
                {date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
            </time>
        </p>
    );
}

export default AiContextTimestamp;