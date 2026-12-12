import { SiteIcon } from "@/components/site-icon";
import { PASSWORD_RULES, passwordStrength } from "./password-rules.ts";

/**
 * Live checklist and 3-bar meter under a new-password field. Hidden until the
 * host starts typing; each pill turns green as its rule passes.
 */
export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const strength = passwordStrength(password);
  return (
    <div className="pw-strength" data-level={strength.level}>
      <div className="pw-meter">
        <div className="pw-bars" aria-hidden="true">
          {[1, 2, 3].map((bar) => (
            <span key={bar} data-on={strength.level >= bar} />
          ))}
        </div>
        <span className="pw-meter-label" aria-live="polite">
          {strength.label}
        </span>
      </div>
      <ul className="pw-pills" aria-label="Password rules">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(password);
          return (
            <li key={rule.id} className="pw-pill" data-met={met}>
              <SiteIcon name={met ? "check" : "close"} />
              {rule.label}
              <span className="sr-only">{met ? " (done)" : " (missing)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
