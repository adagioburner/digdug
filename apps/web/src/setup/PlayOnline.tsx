/** Whether the game is stored on the server, for others to join (GDD §11.2). */
export function PlayOnline({ on, disabled = false, onSwitch }: { readonly on: boolean; readonly disabled?: boolean; readonly onSwitch: () => void }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={on} disabled={disabled} onChange={onSwitch} />
      <span>
        Play online
        <span className="note">Others can ask to join, and the game is kept in your games.</span>
      </span>
    </label>
  );
}
