import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  Bean,
  BeanInput,
  BrewInput,
  BrewRecord,
  CoffeeData,
  Equipment,
  EquipmentCategory,
  EquipmentInput,
} from '../domain/types';
import { clearStoredData, emptyData, loadData, parseImport, saveData } from './storage';

export interface StoreValue {
  data: CoffeeData;
  loadError: string | null;
  saveError: string | null;
  addBean(input: BeanInput): Bean;
  updateBean(id: string, input: BeanInput): void;
  deleteBean(id: string): void;
  addRecord(input: BrewInput): BrewRecord;
  updateRecord(id: string, input: BrewInput): void;
  deleteRecord(id: string): void;
  addEquipment(input: EquipmentInput): Equipment;
  updateEquipment(id: string, input: EquipmentInput): void;
  deleteEquipment(id: string): void;
  setEquipmentDefault(id: string, value: boolean): void;
  clearAll(): void;
  importData(text: string): string | null;
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function nowISO(): string {
  return new Date().toISOString();
}

function clearOtherDefaults(list: Equipment[], category: EquipmentCategory, keepId: string): Equipment[] {
  return list.map((item) =>
    item.id !== keepId && item.category === category ? { ...item, isDefault: false } : item,
  );
}

const StoreContext = createContext<StoreValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const loaded = useMemo(() => loadData(), []);
  const [data, setData] = useState<CoffeeData>(loaded.data);
  const [saveError, setSaveError] = useState<string | null>(null);
  const dataRef = useRef(data);

  const mutate = useCallback((update: (current: CoffeeData) => CoffeeData) => {
    const next = update(dataRef.current);
    dataRef.current = next;
    setData(next);
    try {
      saveData(next);
      setSaveError(null);
    } catch {
      setSaveError('保存失败：浏览器存储不可用或空间已满。');
    }
  }, []);

  const addBean = useCallback(
    (input: BeanInput): Bean => {
      const timestamp = nowISO();
      const bean: Bean = { ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp };
      mutate((current) => ({ ...current, beans: [...current.beans, bean] }));
      return bean;
    },
    [mutate],
  );

  const updateBean = useCallback(
    (id: string, input: BeanInput) => {
      mutate((current) => ({
        ...current,
        beans: current.beans.map((bean) =>
          bean.id === id ? { ...bean, ...input, updatedAt: nowISO() } : bean,
        ),
      }));
    },
    [mutate],
  );

  const deleteBean = useCallback(
    (id: string) => {
      mutate((current) => ({
        ...current,
        beans: current.beans.filter((bean) => bean.id !== id),
        records: current.records.filter((record) => record.beanId !== id),
      }));
    },
    [mutate],
  );

  const addRecord = useCallback(
    (input: BrewInput): BrewRecord => {
      const timestamp = nowISO();
      const record: BrewRecord = { ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp };
      mutate((current) => ({ ...current, records: [...current.records, record] }));
      return record;
    },
    [mutate],
  );

  const updateRecord = useCallback(
    (id: string, input: BrewInput) => {
      mutate((current) => ({
        ...current,
        records: current.records.map((record) =>
          record.id === id ? { ...record, ...input, updatedAt: nowISO() } : record,
        ),
      }));
    },
    [mutate],
  );

  const deleteRecord = useCallback(
    (id: string) => {
      mutate((current) => ({
        ...current,
        records: current.records.filter((record) => record.id !== id),
      }));
    },
    [mutate],
  );

  const addEquipment = useCallback(
    (input: EquipmentInput): Equipment => {
      const timestamp = nowISO();
      const item: Equipment = { ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp };
      mutate((current) => {
        const list = input.isDefault
          ? clearOtherDefaults(current.equipment, input.category, item.id)
          : current.equipment;
        return { ...current, equipment: [...list, item] };
      });
      return item;
    },
    [mutate],
  );

  const updateEquipment = useCallback(
    (id: string, input: EquipmentInput) => {
      mutate((current) => {
        let list = current.equipment.map((item) =>
          item.id === id ? { ...item, ...input, updatedAt: nowISO() } : item,
        );
        if (input.isDefault) list = clearOtherDefaults(list, input.category, id);
        return { ...current, equipment: list };
      });
    },
    [mutate],
  );

  const deleteEquipment = useCallback(
    (id: string) => {
      mutate((current) => ({
        ...current,
        equipment: current.equipment.filter((item) => item.id !== id),
        records: current.records.map((record) => ({
          ...record,
          grinderId: record.grinderId === id ? null : record.grinderId,
          kettleId: record.kettleId === id ? null : record.kettleId,
          scaleId: record.scaleId === id ? null : record.scaleId,
          dripperId: record.dripperId === id ? null : record.dripperId,
          filterPaperId: record.filterPaperId === id ? null : record.filterPaperId,
        })),
      }));
    },
    [mutate],
  );

  const setEquipmentDefault = useCallback(
    (id: string, value: boolean) => {
      mutate((current) => {
        const target = current.equipment.find((item) => item.id === id);
        if (!target) return current;
        let list = current.equipment.map((item) =>
          item.id === id ? { ...item, isDefault: value, updatedAt: nowISO() } : item,
        );
        if (value) list = clearOtherDefaults(list, target.category, id);
        return { ...current, equipment: list };
      });
    },
    [mutate],
  );

  const clearAll = useCallback(() => {
    mutate(() => emptyData());
    try {
      clearStoredData();
    } catch {
      // Storage may be unavailable; the in-memory clear still applies.
    }
  }, [mutate]);

  const importData = useCallback(
    (text: string): string | null => {
      const result = parseImport(text);
      if (!result.ok) return result.error;
      mutate(() => result.value);
      return null;
    },
    [mutate],
  );

  const value: StoreValue = {
    data,
    loadError: loaded.error,
    saveError,
    addBean,
    updateBean,
    deleteBean,
    addRecord,
    updateRecord,
    deleteRecord,
    addEquipment,
    updateEquipment,
    deleteEquipment,
    setEquipmentDefault,
    clearAll,
    importData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside DataProvider');
  return store;
}
