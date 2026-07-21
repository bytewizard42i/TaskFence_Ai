/**
 * Creates a clear visual transition from the user-facing TaskFence experience
 * into the operator-safety explanation. Keeping this divider separate from the
 * notification center lets either section move without coupling its layout to
 * the other component.
 */
export function OperatorNotificationTransition() {
  return (
    <div
      className="operator-notification-transition"
      role="separator"
      aria-label="A peek behind the curtain at TaskFence.me"
    >
      <span aria-hidden="true" />
      <p>A peek behind the curtain at TaskFence.me</p>
      <span aria-hidden="true" />
    </div>
  );
}
