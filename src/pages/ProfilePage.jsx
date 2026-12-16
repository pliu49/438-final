import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useUserData } from '../context/UserDataContext';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import { CATEGORIES } from '../utils/categories';

const RADIUS_OPTIONS = [5, 10, 25, 50];

export function ProfilePage() {
  const { profile, saveProfile, canSave } = useUserData();
  const [form, setForm] = useState(profile);
  const [saved, setSaved] = useState(false);

  // Firestore can hand over the profile after this page has mounted.
  useEffect(() => {
    setForm(profile);
  }, [profile]);

  if (!canSave) {
    return (
      <main className="page narrow">
        <h1>Profile</h1>
        <p>
          <Link to="/signin">Sign in</Link> to set your home neighborhood and search defaults.
        </p>
      </main>
    );
  }

  const toggleCategory = (category) => {
    const current = form.favoriteCategories;
    setForm({
      ...form,
      favoriteCategories: current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    });
    setSaved(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await saveProfile(form);
    setSaved(true);
  };

  return (
    <main className="page narrow">
      <h1>Profile</h1>
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Home neighborhood
          <select
            value={form.neighborhood}
            onChange={(event) => {
              setForm({ ...form, neighborhood: event.target.value });
              setSaved(false);
            }}
          >
            <option value="">Not set</option>
            {NEIGHBORHOODS.map((place) => (
              <option key={place.name} value={place.name}>
                {place.name}
              </option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend>Favorite categories</legend>
          {CATEGORIES.map((category) => (
            <label key={category} className="check">
              <input
                type="checkbox"
                checked={form.favoriteCategories.includes(category)}
                onChange={() => toggleCategory(category)}
              />
              {category}
            </label>
          ))}
        </fieldset>

        <label>
          Default search radius
          <select
            value={String(form.radiusMiles)}
            onChange={(event) => {
              setForm({ ...form, radiusMiles: Number(event.target.value) });
              setSaved(false);
            }}
          >
            {RADIUS_OPTIONS.map((miles) => (
              <option key={miles} value={String(miles)}>
                {miles} miles
              </option>
            ))}
          </select>
        </label>

        <div className="form-actions">
          <button type="submit" className="button button-primary">
            Save profile
          </button>
          {saved && <span role="status">Saved</span>}
        </div>
      </form>
    </main>
  );
}
