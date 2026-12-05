import { useEffect, useState, type SyntheticEvent } from "react";
import {
    ApiError,
    updateDeliverableLinks,
    type BoardDetails,
    type DeliverableLinks,
} from "../../api/boards.ts";
import "./DeliverableBanner.css";

type LinkKey = keyof DeliverableLinks;

const FIELDS: { key: LinkKey; label: string }[] = [
    { key: "presentationLink", label: "Presentation" },
    { key: "demoLink", label: "Demo" },
    { key: "reportLink", label: "Report" },
    { key: "documentationLink", label: "Documentation" },
];

type Drafts = Record<LinkKey, string>;

type DeliverableBannerProps = {
    board: BoardDetails;
    canEdit: boolean;
    onSaved: (board: BoardDetails) => void;
};

function toDrafts(board: BoardDetails): Drafts {
    return {
        presentationLink: board.presentationLink ?? "",
        demoLink: board.demoLink ?? "",
        reportLink: board.reportLink ?? "",
        documentationLink: board.documentationLink ?? "",
    };
}

function isValidUrl(value: string): boolean {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
}

function DeliverableBanner({ board, canEdit, onSaved }: DeliverableBannerProps) {
    const [drafts, setDrafts] = useState<Drafts>(() => toDrafts(board));
    const [busy, setBusy] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    // Reset the boxes when a different board (or fresh data) arrives
    useEffect(() => {
        setDrafts(toDrafts(board));
    }, [board]);

    const saved = toDrafts(board);
    const dirty = FIELDS.some(({ key }) => drafts[key].trim() !== saved[key]);

    async function handleSave(event: SyntheticEvent<HTMLFormElement>) {
        event.preventDefault();
        setErrorMessage(null);
        setStatusMessage(null);

        const invalid = FIELDS.find(({ key }) => {
            const value = drafts[key].trim();
            return value !== "" && !isValidUrl(value);
        });
        if (invalid) {
            setErrorMessage(`${invalid.label} must be a full link starting with http:// or https://.`);
            return;
        }

        const links: DeliverableLinks = {
            presentationLink: drafts.presentationLink.trim() || null,
            demoLink: drafts.demoLink.trim() || null,
            reportLink: drafts.reportLink.trim() || null,
            documentationLink: drafts.documentationLink.trim() || null,
        };

        setBusy(true);
        try {
            onSaved(await updateDeliverableLinks(board.id, links));
            setStatusMessage("Links saved.");
        } catch (err) {
            setErrorMessage(err instanceof ApiError ? err.message : "Couldn't save the links. Please try again.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className="deliverable-banner" onSubmit={handleSave} aria-label="Project deliverables">
            <div className="deliverable-grid">
                {FIELDS.map(({ key, label }) => {
                    const hasLink = saved[key] !== "";
                    const inputId = `deliverable-${key}`;

                    return (
                        <div key={key} className="deliverable-item">
                            <div className="deliverable-heading">
                                <label htmlFor={inputId}>{label}</label>
                                <span
                                    className={`deliverable-dot${hasLink ? " deliverable-dot-filled" : ""}`}
                                    role="img"
                                    aria-label={hasLink ? `${label} link added` : `No ${label} link yet`}
                                    title={hasLink ? "Link added" : "No link yet"}
                                />
                            </div>

                            {canEdit ? (
                                <input
                                    id={inputId}
                                    type="url"
                                    inputMode="url"
                                    autoComplete="off"
                                    placeholder="Paste a link"
                                    value={drafts[key]}
                                    onChange={(event) => setDrafts({ ...drafts, [key]: event.target.value })}
                                />
                            ) : hasLink ? (
                                <a id={inputId} href={saved[key]} target="_blank" rel="noopener noreferrer">
                                    Open {label.toLowerCase()}
                                </a>
                            ) : (
                                <span id={inputId} className="deliverable-empty">
									Not added yet
								</span>
                            )}
                        </div>
                    );
                })}
            </div>

            {canEdit && (
                <div className="deliverable-actions">
                    <button type="submit" className="deliverable-save" disabled={busy || !dirty}>
                        Save links
                    </button>
                    <p className="deliverable-message" role="status">
                        {statusMessage}
                    </p>
                    <p className="deliverable-error" role="alert">
                        {errorMessage}
                    </p>
                </div>
            )}
        </form>
    );
}

export default DeliverableBanner;