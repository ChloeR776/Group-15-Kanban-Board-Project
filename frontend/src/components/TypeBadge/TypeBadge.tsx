import "./TypeBadge.css";

type TypeBadgeProps = {
    type: string | null | undefined;
};

const BADGES = {
    bug: { label: "Bug", className: "type-badge-bug" },
    feature: { label: "Feature", className: "type-badge-feature" },
} as const;

function BugIcon() {
    return (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="6" r="2.5" />
            <ellipse cx="12" cy="14" rx="4.5" ry="6" />
            <path d="M12 8.5v11.5" />
            <path d="M7.5 12H3M16.5 12H21M7.7 17.5L4.5 19.5M16.3 17.5l3.2 2M8.5 4L6.5 2M15.5 4l2-2" />
        </svg>
    );
}

function CogIcon() {
    return (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
            <path
                fillRule="evenodd"
                d="M10.3 2h3.4l.5 2.6a7.6 7.6 0 0 1 1.9.8l2.2-1.5 2.4 2.4-1.5 2.2c.3.6.6 1.2.8 1.9l2.6.5v3.4l-2.6.5a7.6 7.6 0 0 1-.8 1.9l1.5 2.2-2.4 2.4-2.2-1.5c-.6.3-1.2.6-1.9.8l-.5 2.6h-3.4l-.5-2.6a7.6 7.6 0 0 1-1.9-.8l-2.2 1.5-2.4-2.4 1.5-2.2a7.6 7.6 0 0 1-.8-1.9L2 13.7v-3.4l2.6-.5c.2-.7.5-1.3.8-1.9L3.9 5.7l2.4-2.4 2.2 1.5c.6-.3 1.2-.6 1.9-.8L10.3 2zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"
            />
        </svg>
    );
}

function TypeBadge({ type }: TypeBadgeProps) {
    if (type !== "bug" && type !== "feature") {
        return null;
    }
    const { label, className } = BADGES[type];

    return (
        <span className={`type-badge ${className}`} role="img" aria-label={label} title={label}>
			{type === "bug" ? <BugIcon /> : <CogIcon />}
		</span>
    );
}

export default TypeBadge;