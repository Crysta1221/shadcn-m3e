import { useEffect, useState, type ComponentProps } from "react";
import { Button } from "@/components/m3e/button";
import { createToastManager, Toaster } from "@/components/m3e/toast";

type ToastPreviewProps = {
  title: string;
  description?: string;
  type?: string;
  label?: string;
  variant?: ComponentProps<typeof Button>["variant"];
};

/** Each preview owns its stack, including the editor's off-screen measuring pass. */
export function ToastPreview({ title, description, type, label, variant }: ToastPreviewProps) {
  const [manager] = useState(() => createToastManager());
  useEffect(() => {
    if (label !== undefined) return;
    const id = manager.add({ title, description, type, timeout: 0 });
    return () => manager.close(id);
  }, [manager, title, description, type, label]);
  return (
    <Toaster toastManager={manager}>
      {label !== undefined && (
        <Button variant={variant} onClick={() => manager.add({ title, description, type })}>
          {label}
        </Button>
      )}
    </Toaster>
  );
}
