import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2, Utensils } from 'lucide-react';
import type { FitnessProfile, FoodItem, FoodLog } from '../types/gym.ts';
import { api } from '../utils/api.ts';

interface FoodTrackerModuleProps {
  foodItems: FoodItem[];
  foodLogs: FoodLog[];
  profile: FitnessProfile | null;
  todayStr: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function FoodTrackerModule({
  foodItems,
  foodLogs,
  profile,
  todayStr,
  onRefresh,
  onNotify,
}: FoodTrackerModuleProps) {
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Quick log from database
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [foodName, setFoodName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('serving');
  const [calories, setCalories] = useState(200);
  const [proteinG, setProteinG] = useState(20);
  const [mealType, setMealType] = useState<'Breakfast' | 'Lunch' | 'Dinner' | 'Snack'>('Lunch');
  const [submittingLog, setSubmittingLog] = useState(false);

  // Add custom reusable food item
  const [customName, setCustomName] = useState('');
  const [customServing, setCustomServing] = useState('100g');
  const [customCalories, setCustomCalories] = useState(150);
  const [customProtein, setCustomProtein] = useState(15);
  const [customCarbs, setCustomCarbs] = useState(10);
  const [customFats, setCustomFats] = useState(4);
  const [submittingItem, setSubmittingItem] = useState(false);

  const handleSelectFoodItem = (idStr: string) => {
    setSelectedItemId(idStr);
    const item = foodItems.find((f) => String(f.id) === idStr);
    if (item) {
      setFoodName(item.name);
      setUnit(item.serving_size);
      setCalories(Math.round(item.calories * quantity));
      setProteinG(Math.round(item.protein_g * quantity * 10) / 10);
    }
  };

  const handleQuantityChange = (qty: number) => {
    setQuantity(qty);
    const item = foodItems.find((f) => String(f.id) === selectedItemId);
    if (item) {
      setCalories(Math.round(item.calories * qty));
      setProteinG(Math.round(item.protein_g * qty * 10) / 10);
    }
  };

  const handleLogSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!foodName.trim()) {
      onNotify('Select a food item or enter a food name.', 'error');
      return;
    }
    setSubmittingLog(true);
    try {
      await api.createFoodLog({
        food_item_id: selectedItemId ? Number(selectedItemId) : null,
        food_name: foodName.trim(),
        quantity: Number(quantity) || 1,
        unit: unit.trim() || 'serving',
        calories: Number(calories) || 0,
        protein_g: Number(proteinG) || 0,
        log_date: selectedDate,
        meal_type: mealType,
      });
      setSelectedItemId('');
      setFoodName('');
      setQuantity(1);
      await onRefresh();
      onNotify('Food entry logged.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to log food entry.', 'error');
    } finally {
      setSubmittingLog(false);
    }
  };

  const handleCustomFoodSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) {
      onNotify('Enter a name for the custom food item.', 'error');
      return;
    }
    setSubmittingItem(true);
    try {
      await api.createFoodItem({
        name: customName.trim(),
        serving_size: customServing.trim() || '1 serving',
        calories: Number(customCalories) || 0,
        protein_g: Number(customProtein) || 0,
        carbs_g: Number(customCarbs) || 0,
        fats_g: Number(customFats) || 0,
      });
      setCustomName('');
      await onRefresh();
      onNotify('Custom food added to your reusable database.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to add custom food.', 'error');
    } finally {
      setSubmittingItem(false);
    }
  };

  const handleDeleteLog = async (log: FoodLog) => {
    try {
      await api.deleteFoodLog(log.id);
      await onRefresh();
      onNotify(`Removed "${log.food_name}".`, 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to delete food entry.', 'error');
    }
  };

  const logsForDate = useMemo(
    () => foodLogs.filter((l) => l.log_date === selectedDate),
    [foodLogs, selectedDate]
  );

  const totalCalories = Math.round(logsForDate.reduce((s, l) => s + l.calories, 0));
  const totalProtein = Math.round(logsForDate.reduce((s, l) => s + l.protein_g, 0) * 10) / 10;
  const targetCalories = profile?.daily_calorie_target || 2400;
  const targetProtein = profile?.daily_protein_target || 145;

  const calPct = Math.min(100, Math.round((totalCalories / targetCalories) * 100));
  const protPct = Math.min(100, Math.round((totalProtein / targetProtein) * 100));

  return (
    <div className="space-y-6">
      {/* Daily Nutrition Summary */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Selected Date</span>
            <Utensils className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <input
            type="date"
            aria-label="Nutrition log date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
          />
          <p className="mt-2 text-xs text-slate-400">
            {logsForDate.length} meals or snacks recorded
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <p className="text-xs text-slate-400">Daily Protein Intake</p>
          <p className="mt-2 text-3xl font-semibold text-slate-100 font-mono-tabular" data-testid="daily-protein-total">
            {totalProtein}g <span className="text-sm font-normal text-slate-400">/ {targetProtein}g</span>
          </p>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${protPct}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">{protPct}% of daily target</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <p className="text-xs text-slate-400">Daily Calorie Intake</p>
          <p className="mt-2 text-3xl font-semibold text-slate-100 font-mono-tabular" data-testid="daily-calorie-total">
            {totalCalories} <span className="text-sm font-normal text-slate-400">/ {targetCalories} kcal</span>
          </p>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-sky-400" style={{ width: `${calPct}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">{calPct}% of daily reference</p>
        </div>
      </section>

      {/* Log Food Entry + Add Custom Food Item */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <h2 className="text-lg font-semibold text-slate-100">Log Food Entry</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Pick from your reusable food database or enter custom macros directly
          </p>

          <form onSubmit={handleLogSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="food-select" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Saved Food Database
                </label>
                <select
                  id="food-select"
                  value={selectedItemId}
                  onChange={(e) => handleSelectFoodItem(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
                >
                  <option value="">-- Enter manually or select item --</option>
                  {foodItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.protein_g}g P · {item.calories} kcal)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="meal-type" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Meal Category
                </label>
                <select
                  id="meal-type"
                  value={mealType}
                  onChange={(e) =>
                    setMealType(e.target.value as 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack')
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snack">Snack</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="food-name-input" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Food Name
                </label>
                <input
                  id="food-name-input"
                  type="text"
                  required
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  placeholder="e.g. Grilled Chicken Breast"
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="food-qty" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Servings
                </label>
                <input
                  id="food-qty"
                  type="number"
                  min="0.25"
                  step="0.25"
                  value={quantity}
                  onChange={(e) => handleQuantityChange(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>

              <div>
                <label htmlFor="food-unit" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Serving Label
                </label>
                <input
                  id="food-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="food-cal" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Calories (kcal)
                </label>
                <input
                  id="food-cal"
                  type="number"
                  min={0}
                  required
                  value={calories}
                  onChange={(e) => setCalories(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="food-prot" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Protein (g)
                </label>
                <input
                  id="food-prot"
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={proteinG}
                  onChange={(e) => setProteinG(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingLog}
              className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors"
            >
              {submittingLog ? 'Saving...' : 'Add Food Log'}
            </button>
          </form>
        </div>

        {/* Add Custom Food to Database */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <div className="flex items-center gap-2 mb-1">
            <Plus className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-100">Add Custom Food Item</h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Save reusable foods to your personal nutrition catalog
          </p>

          <form onSubmit={handleCustomFoodSubmit} className="space-y-3">
            <div>
              <label htmlFor="custom-food-name" className="block text-xs font-medium text-slate-300 mb-1">
                Food Name
              </label>
              <input
                id="custom-food-name"
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Protein Overnight Oats"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div>
              <label htmlFor="custom-food-serving" className="block text-xs font-medium text-slate-300 mb-1">
                Default Serving Size
              </label>
              <input
                id="custom-food-serving"
                type="text"
                value={customServing}
                onChange={(e) => setCustomServing(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="custom-food-cal" className="block text-xs text-slate-300 mb-1">
                  Calories
                </label>
                <input
                  id="custom-food-cal"
                  type="number"
                  min={0}
                  value={customCalories}
                  onChange={(e) => setCustomCalories(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="custom-food-prot" className="block text-xs text-slate-300 mb-1">
                  Protein (g)
                </label>
                <input
                  id="custom-food-prot"
                  type="number"
                  min={0}
                  step="0.5"
                  value={customProtein}
                  onChange={(e) => setCustomProtein(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="custom-food-carbs" className="block text-xs text-slate-300 mb-1">
                  Carbs (g)
                </label>
                <input
                  id="custom-food-carbs"
                  type="number"
                  min={0}
                  step="0.5"
                  value={customCarbs}
                  onChange={(e) => setCustomCarbs(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="custom-food-fats" className="block text-xs text-slate-300 mb-1">
                  Fats (g)
                </label>
                <input
                  id="custom-food-fats"
                  type="number"
                  min={0}
                  step="0.5"
                  value={customFats}
                  onChange={(e) => setCustomFats(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingItem}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-4 py-2 text-sm font-medium text-slate-100 transition-colors"
            >
              {submittingItem ? 'Saving...' : 'Save to Food Database'}
            </button>
          </form>
        </div>
      </section>

      {/* Food Logs Table for Selected Date */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6">
        <h2 className="text-lg font-semibold text-slate-100 mb-4">
          Nutrition Log for {selectedDate}
        </h2>
        {logsForDate.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No food entries logged for {selectedDate}. Use the form above to record your meals.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Food Item</th>
                  <th className="py-2.5 px-4 font-medium">Meal</th>
                  <th className="py-2.5 px-4 font-medium">Amount</th>
                  <th className="py-2.5 px-4 font-medium text-right">Protein</th>
                  <th className="py-2.5 px-4 font-medium text-right">Calories</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {logsForDate.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30">
                    <td className="py-3 pr-4 font-medium text-slate-100">{log.food_name}</td>
                    <td className="py-3 px-4 text-slate-300">{log.meal_type}</td>
                    <td className="py-3 px-4 text-slate-400 font-mono-tabular">
                      {log.quantity} × {log.unit}
                    </td>
                    <td className="py-3 px-4 text-right text-emerald-400 font-mono-tabular">
                      {log.protein_g} g
                    </td>
                    <td className="py-3 px-4 text-right text-slate-200 font-mono-tabular">
                      {log.calories} kcal
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log)}
                        aria-label={`Delete ${log.food_name}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-rose-500/70 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
