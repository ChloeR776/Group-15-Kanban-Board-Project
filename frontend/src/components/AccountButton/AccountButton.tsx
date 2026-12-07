import "./AccountButton.css";

type AccountButtonProps = {
	onClick: () => void;
};

function AccountButton({ onClick }: AccountButtonProps) {
	return (
		<button type="button" className="button account-button" aria-label="Account" onClick={onClick}>
			<svg
				width={24}
				height={24}
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth={2}
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
			>
				<circle cx="12" cy="8" r="4" />
				<path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
			</svg>
		</button>
	);
}

export default AccountButton;
