export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="bg-rose-50 text-rose-700 text-sm px-4 py-2 border-b border-rose-200 flex justify-between">
      <span>{message}</span>
      <button onClick={onDismiss} className="font-semibold">
        ×
      </button>
    </div>
  );
}
