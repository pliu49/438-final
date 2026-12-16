import { useNavigate } from 'react-router-dom';
import { useUserData } from '../context/UserDataContext';

export function SaveButton({ event }) {
  const navigate = useNavigate();
  const { plans, canSave, savePlan, removePlan } = useUserData();
  const saved = Boolean(plans[event.id]);

  const handleClick = () => {
    if (!canSave) {
      navigate('/signin');
      return;
    }
    if (saved) {
      removePlan(event.id);
      return;
    }
    // Distance is relative to wherever the user was when they saved it, so don't store it.
    const { distanceMiles, ...eventToSave } = event;
    savePlan(eventToSave);
  };

  return (
    <button
      type="button"
      className={`button save-button${saved ? ' saved' : ''}`}
      aria-pressed={saved}
      onClick={handleClick}
    >
      {saved ? 'Saved' : canSave ? 'Save' : 'Sign in to save'}
    </button>
  );
}
