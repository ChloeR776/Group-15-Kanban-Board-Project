import { PASSWORD_RULES } from "../../helpers/password.ts";
import "./PasswordRulesList.css";

type PasswordRulesListProps = {
	id: string;
	password: string;
};

function PasswordRulesList({ id, password }: PasswordRulesListProps) {
	return (
		<ul id={id} className="password-rules">
			{PASSWORD_RULES.map((rule) => {
				const met = rule.isMet(password);
				return (
					<li key={rule.label} className={met ? "password-rule met" : "password-rule"}>
						<span aria-hidden="true">{met ? "✓" : "•"}</span> {rule.label}
						<span className="visually-hidden">{met ? " (done)" : " (needed)"}</span>
					</li>
				);
			})}
		</ul>
	);
}

export default PasswordRulesList;
