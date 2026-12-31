import React, { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import Button from '../../components/Button';
import BudgetSelector, { MAX_BUDGET } from '../../components/BudgetSelector';
import {
  ACCOMMODATION_PREFERENCES,
  ACTIVITY_PREFERENCES,
  FOOD_PREFERENCES,
  TRAVEL_INTERESTS,
  TRAVEL_VIBES,
} from '../../data/mockData';

function TagGroupSelector({
  label,
  presets,
  selected,
  onChange,
  placeholder,
  maxItems = 15,
}) {
  const [customValue, setCustomValue] = useState('');
  const [adding, setAdding] = useState(false);
  const allOptions = [...presets];
  for (const item of selected) {
    if (!allOptions.some((preset) => preset.toLowerCase() === item.toLowerCase())) {
      allOptions.push(item);
    }
  }

  const toggleItem = (item) => {
    const exists = selected.some((entry) => entry.toLowerCase() === item.toLowerCase());
    if (exists) {
      onChange(selected.filter((entry) => entry.toLowerCase() !== item.toLowerCase()));
    } else if (selected.length < maxItems) {
      onChange([...selected, item]);
    }
  };

  const addCustom = () => {
    const clean = customValue.replace(/\s+/g, ' ').trim();
    if (clean.length < 2 || clean.length > 40) return;
    if (!selected.some((entry) => entry.toLowerCase() === clean.toLowerCase()) && selected.length < maxItems) {
      onChange([...selected, clean]);
    }
    setCustomValue('');
  };

  return (
    <fieldset>
      <legend className="flex w-full items-baseline justify-between gap-3 text-lg font-bold tracking-[-0.02em] text-ink">
        {label}
        <span className="tnum text-[15px] font-medium tracking-normal text-muted">{selected.length ? `${selected.length} chosen` : ''}</span>
      </legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {allOptions.map((item) => {
          const isSelected = selected.some((entry) => entry.toLowerCase() === item.toLowerCase());
          const isCustom = !presets.some((preset) => preset.toLowerCase() === item.toLowerCase());
          return (
            <button
              key={item}
              type="button"
              onClick={() => toggleItem(item)}
              aria-pressed={isSelected}
              className={`tap inline-flex min-h-11 items-center gap-1.5 rounded px-4 text-[15px] font-medium ${
                isSelected ? 'bg-action text-white' : 'bg-wash text-ink hover:bg-pale'
              }`}
            >
              {isSelected && <Check className="h-4 w-4" strokeWidth={2.5} />}
              <span>{item}</span>
              {isCustom && isSelected && <X className="h-4 w-4 opacity-80" />}
            </button>
          );
        })}
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="tap inline-flex min-h-11 items-center gap-1.5 rounded border-2 border-dashed border-slate-300 px-4 text-[15px] font-medium text-action hover:border-action"
          >
            <Plus className="h-4 w-4" /> Your own
          </button>
        )}
      </div>
      {adding && (
        <div className="unfold mt-2.5 flex gap-2">
          <input
            type="text"
            maxLength={40}
            autoFocus
            aria-label={`Your own: ${label}`}
            value={customValue}
            onChange={(e) => setCustomValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder={placeholder}
            className="field min-w-0 flex-1"
          />
          <Button type="button" variant="outline" onClick={addCustom} iconLeft={<Plus className="h-4 w-4" />}>
            Add
          </Button>
        </div>
      )}
    </fieldset>
  );
}

export default function MemberPreferencesForm({
  initialPreferences,
  onSubmit,
  onCancel,
  isSaving = false,
  title = 'Update my preferences',
  description = 'These preferences are yours and can be updated later.',
  submitLabel = 'Save my preferences',
  budgetLabel = 'Your individual budget',
  budgetInputId = 'member-budget',
  showHeader = true,
  className = 'space-y-9 panel p-5 sm:p-8',
}) {
  const [budget, setBudget] = useState('');
  const [vibes, setVibes] = useState([]);
  const [interests, setInterests] = useState([]);
  const [foodPreferences, setFoodPreferences] = useState([]);
  const [accommodationPreferences, setAccommodationPreferences] = useState([]);
  const [activityPreferences, setActivityPreferences] = useState([]);
  const [error, setError] = useState('');

  const serializedInitial = JSON.stringify({
    submitted: Boolean(initialPreferences?.submitted),
    budget: initialPreferences?.budget ?? null,
    travelVibe: initialPreferences?.travelVibe || '',
    interests: initialPreferences?.interests || [],
    foodPreferences: initialPreferences?.foodPreferences || [],
    accommodationPreferences: initialPreferences?.accommodationPreferences || [],
    activityPreferences: initialPreferences?.activityPreferences || [],
  });

  useEffect(() => {
    const parsed = JSON.parse(serializedInitial);
    const submitted = Boolean(parsed.submitted);
    setBudget(submitted && parsed.budget ? String(parsed.budget) : '');
    const parsedVibes = submitted
      ? String(parsed.travelVibe || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : [];
    setVibes(parsedVibes);
    setInterests(submitted ? parsed.interests : []);
    setFoodPreferences(submitted ? parsed.foodPreferences : []);
    setAccommodationPreferences(submitted ? parsed.accommodationPreferences : []);
    setActivityPreferences(submitted ? parsed.activityPreferences : []);
  }, [serializedInitial]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const numericBudget = Number(budget);
    if (!Number.isSafeInteger(numericBudget) || numericBudget <= 0 || numericBudget > MAX_BUDGET) {
      setError('Enter a whole-rupee budget from ₹1 to ₹10,00,000.');
      return;
    }
    if (!vibes.length) {
      setError('Choose or add at least one preferred travel vibe.');
      return;
    }
    if (!interests.length) {
      setError('Select or add at least one travel interest.');
      return;
    }
    setError('');
    try {
      await onSubmit({
        budget: numericBudget,
        vibe: vibes.join(', '),
        interests,
        foodPreferences,
        accommodationPreferences,
        activityPreferences,
      });
    } catch (submitError) {
      setError(submitError.message || 'Unable to save your preferences. Try again.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className={className}>
      {showHeader && (
        <div>
          <h2 className="text-[1.75rem] font-bold leading-tight tracking-[-0.03em] text-ink">{title}</h2>
          <p className="mt-1.5 text-base text-muted">{description}</p>
        </div>
      )}

      <BudgetSelector
        id={budgetInputId}
        label={budgetLabel}
        value={budget}
        onChange={setBudget}
      />

      <TagGroupSelector
        label="How do you like to travel? Pick one or more"
        presets={TRAVEL_VIBES}
        selected={vibes}
        onChange={setVibes}
        placeholder="Add custom travel style (e.g., Slow Backpacker)"
        maxItems={10}
      />

      <TagGroupSelector
        label="What do you want to do? Pick one or more"
        presets={TRAVEL_INTERESTS}
        selected={interests}
        onChange={setInterests}
        placeholder="Add custom interest (e.g., Temple Architecture)"
        maxItems={20}
      />

      <TagGroupSelector
        label="What do you like to eat?"
        presets={FOOD_PREFERENCES}
        selected={foodPreferences}
        onChange={setFoodPreferences}
        placeholder="Add food preference (e.g., South Indian Filter Coffee)"
      />

      <TagGroupSelector
        label="Where do you like to stay?"
        presets={ACCOMMODATION_PREFERENCES}
        selected={accommodationPreferences}
        onChange={setAccommodationPreferences}
        placeholder="Add stay preference (e.g., Heritage Haveli)"
      />

      <TagGroupSelector
        label="Preferred activities"
        presets={ACTIVITY_PREFERENCES}
        selected={activityPreferences}
        onChange={setActivityPreferences}
        placeholder="Add activity preference (e.g., Kayaking)"
      />

      {error && <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      <div className={onCancel ? 'flex flex-wrap justify-end gap-2 pt-1' : ''}>
        {onCancel && (
          <Button type="button" variant="ghost" disabled={isSaving} onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" className={onCancel ? '' : 'w-full'} disabled={isSaving}>
          {isSaving ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
