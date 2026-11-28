import { useState, type InputHTMLAttributes } from "react";
import "./PasswordInput.css";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

function PasswordInput(props: PasswordInputProps) {
	const [visible, setVisible] = useState(false);

	return (
		<div className="password-input">
			<input {...props} type={visible ? "text" : "password"} />
			<button
				type="button"
				className="password-toggle"
				aria-label={visible ? "Hide password" : "Show password"}
				aria-controls={props.id}
				onClick={() => setVisible(!visible)}
			>
				{visible ? "Hide" : "Show"}
			</button>
		</div>
	);
}

export default PasswordInput;
