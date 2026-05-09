import { createEffect, onCleanup } from "solid-js";

export default function Modal(props: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: any;
  footer?: any;
}) {
  createEffect(() => {
    if (props.open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  });

  onCleanup(() => {
    document.body.style.overflow = "";
  });

  if (!props.open) return null;

  return (
    <div class="modal-backdrop" onClick={props.onClose}>
      <div class="modal" onClick={e => e.stopPropagation()}>
        <div class="modal-header">
          <h3 class="text-lg font-semibold">{props.title}</h3>
          <button
            class="text-gray-400 hover:text-gray-600 text-xl"
            onClick={props.onClose}
          >
            ×
          </button>
        </div>
        <div class="modal-body">
          {props.children}
        </div>
        {props.footer && (
          <div class="modal-footer">
            {props.footer}
          </div>
        )}
      </div>
    </div>
  );
}
