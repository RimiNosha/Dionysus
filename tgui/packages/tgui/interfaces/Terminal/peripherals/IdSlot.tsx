import { BooleanLike } from 'common/react';

type IdSlotData = {
  disabled?: BooleanLike;
  label?: string;
};

export const IdSlot = (props: IdSlotData) => {
  return (
    <div className="case">
      <div className="bezel">
        <div className="mouth">
          {!props.disabled && <div className="insertedCard" />}
        </div>
        <div className="strip">
          <div className="led" />
          <div className="arrow" aria-hidden="true" />
          <div className="badge">
            <span className="badge-name">{props.label}</span>
            <span className="badge-sub">TD-IDR209 &middot; 1.44 MB</span>
          </div>
          <button
            className="eject"
            type="button"
            aria-label="Eject"
            disabled={!!props.disabled}
          >
            <span className="eject-icon" />
          </button>
        </div>
      </div>
    </div>
  );
};
