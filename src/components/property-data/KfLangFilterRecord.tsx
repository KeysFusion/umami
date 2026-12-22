'use client';
// KeysFusion: filter record for the browser language list (kf_langs), matched per language tag.
import { Button, Column, Grid, Icon, Label, ListItem, Loading, Select } from '@umami/react-zen';
import { useMemo, useState } from 'react';
import { Empty } from '@/components/common/Empty';
import { MultiSelect, MultiSelectItem } from '@/components/common/MultiSelect';
import { useLocale, useMessages, usePropertyValuesQuery } from '@/components/hooks';
import { X } from '@/components/icons';
import { DATA_TYPE } from '@/lib/constants';
import {
  buildKfLangPattern,
  KF_LANGS,
  type KfLangFilter,
  kfLangLabel,
  kfLangOperatorLabel,
  parseKfLangFilter,
} from '@/lib/kf';
import type { PropertyFilter } from '@/lib/types';

export function KfLangFilterRecord({
  websiteId,
  filter,
  filters,
  onChange,
  onRemove,
}: {
  websiteId: string;
  filter: KfLangFilter;
  filters: PropertyFilter[];
  onChange: (filter: PropertyFilter) => void;
  onRemove: () => void;
}) {
  const { t, messages } = useMessages();
  const { locale } = useLocale();
  const [search, setSearch] = useState('');
  const parsed = parseKfLangFilter(filter) ?? { mode: 'any' as const, langs: [] };
  const { mode, langs: selected } = parsed;

  const { data, isLoading } = usePropertyValuesQuery(
    'session',
    websiteId,
    KF_LANGS,
    DATA_TYPE.string,
    filters.filter(f => f !== filter),
  );

  // Values come back as whole lists ("zh-CN,en-US,en") with session totals; split them into
  // single language tags and add up the totals (only the first tag for "preferred language").
  const languages = useMemo(() => {
    const totals = new Map<string, number>();
    for (const row of (data as Array<{ value: string; total: number }> | undefined) ?? []) {
      const tags = String(row.value ?? '')
        .split(',')
        .map(tag => tag.trim())
        .filter(Boolean);
      for (const tag of mode === 'first' ? tags.slice(0, 1) : [...new Set(tags)]) {
        totals.set(tag, (totals.get(tag) ?? 0) + Number(row.total ?? 0));
      }
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([tag]) => tag);
  }, [data, mode]);

  const filtered = search
    ? languages.filter(tag => tag.toLowerCase().includes(search.toLowerCase()))
    : languages;

  const handleChange = (langs: string[]) =>
    onChange({ ...filter, value: buildKfLangPattern(mode, langs), kfMode: mode } as KfLangFilter);

  return (
    <Column minWidth="0" gap="2">
      <Label>{kfLangLabel(mode, locale)}</Label>
      <Grid columns="1fr auto" gap>
        <Grid columns={{ base: '1fr', md: '200px 1fr' }} gap>
          <Select value="op" isDisabled>
            <ListItem id="op">{kfLangOperatorLabel(mode, locale)}</ListItem>
          </Select>
          <MultiSelect
            value={selected}
            onChange={handleChange}
            searchValue={search}
            onSearch={setSearch}
            allowSearch
            renderValue={vals => (vals.length > 0 ? vals.join(', ') : undefined)}
            renderEmptyState={() =>
              isLoading ? (
                <Loading placement="center" icon="dots" />
              ) : (
                <Empty message={t(messages.noResultsFound)} />
              )
            }
          >
            {filtered.map(tag => (
              <MultiSelectItem key={tag} value={tag}>
                {tag}
              </MultiSelectItem>
            ))}
          </MultiSelect>
        </Grid>
        <Column justifyContent="flex-start">
          <Button onPress={onRemove}>
            <Icon>
              <X />
            </Icon>
          </Button>
        </Column>
      </Grid>
    </Column>
  );
}
