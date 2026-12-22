import {
  Button,
  Column,
  Grid,
  Icon,
  List,
  ListItem,
  ListSection,
  Menu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover,
  Row,
  Select,
} from '@umami/react-zen';
import { endOfDay, subMonths } from 'date-fns';
import type { Key } from 'react';
import { Empty } from '@/components/common/Empty';
import { FilterRecord } from '@/components/common/FilterRecord';
import { type FieldGroup, useFields, useLocale, useMessages, useMobile } from '@/components/hooks';
import { Plus } from '@/components/icons';
import { KfLangFilterRecord } from '@/components/property-data/KfLangFilterRecord';
import { PropertyFilterRecord } from '@/components/property-data/PropertyFilterRecord';
import { OPERATORS } from '@/lib/constants';
import {
  isKfKey,
  KF_LANG_FIRST,
  KF_LANGS,
  KF_SESSION_FIELDS,
  kfGroupLabel,
  kfLabel,
  newKfLangFilter,
  parseKfLangFilter,
} from '@/lib/kf';
import type { SessionPropertyFilter } from '@/lib/types';

export interface FieldFiltersProps {
  websiteId?: string;
  value?: { name: string; operator: string; value: string }[];
  exclude?: string[];
  match?: string;
  onChange?: (data: any) => void;
  onMatchChange?: (match: string) => void;
  /** KeysFusion: kf_* visitor traits are session property filters, edited here as well as in the session data tab. */
  sessionPropertyFilters?: SessionPropertyFilter[];
  onSessionPropertyFiltersChange?: (filters: SessionPropertyFilter[]) => void;
}

export function FieldFilters({
  websiteId,
  value: valueProp,
  exclude = [],
  match = 'all',
  onChange,
  onMatchChange,
  sessionPropertyFilters = [],
  onSessionPropertyFiltersChange,
}: FieldFiltersProps) {
  // Segments saved through the API, or by older versions, may have no filters.
  const value = valueProp ?? [];
  const { t, labels, messages } = useMessages();
  const { fields, groupLabels } = useFields();
  const startDate = subMonths(endOfDay(new Date()), 6);
  const endDate = endOfDay(new Date());
  const { isMobile } = useMobile();
  const { locale } = useLocale();
  const showKf = !!websiteId && !!onSessionPropertyFiltersChange;
  const kfFields = KF_SESSION_FIELDS.filter(field => field.filter);
  const kfFilters = sessionPropertyFilters
    .map((filter, index) => ({ filter, index }))
    .filter(({ filter }) => isKfKey(filter.propertyName));

  const handleKfAdd = (key: string) => {
    if (key === KF_LANGS || key === KF_LANG_FIRST) {
      onSessionPropertyFiltersChange?.([
        ...sessionPropertyFilters,
        newKfLangFilter(key === KF_LANG_FIRST ? 'first' : 'any'),
      ]);
      return;
    }
    const field = KF_SESSION_FIELDS.find(f => f.key === key);
    if (!field) return;
    onSessionPropertyFiltersChange?.([
      ...sessionPropertyFilters,
      { propertyName: field.key, dataType: field.dataType, operator: OPERATORS.equals, value: '' },
    ]);
  };

  const groupedFields = fields
    .filter(({ name }) => !exclude.includes(name))
    .reduce(
      (acc, field) => {
        const group = field.group;
        if (!acc[group]) {
          acc[group] = [];
        }
        acc[group].push(field);
        return acc;
      },
      {} as Record<FieldGroup, typeof fields>,
    );

  const updateFilter = (index: number, props: Record<string, any>) => {
    onChange(value.map((filter, i) => (i === index ? { ...filter, ...props } : filter)));
  };

  const handleAdd = (name: Key) => {
    onChange(value.concat({ name: name.toString(), operator: 'eq', value: '' }));
  };

  const handleChange = (index: number, val: Key) => {
    updateFilter(index, { value: val });
  };

  const handleSelect = (index: number, operator: Key) => {
    updateFilter(index, { operator });
  };

  const handleRemove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <Grid columns={{ base: '1fr', md: '180px 1fr' }} overflow="hidden" gapY="6">
      <Row display={{ base: 'flex', md: 'none' }} alignItems="flex-start">
        <MenuTrigger>
          <Button size="sm">
            <Icon>
              <Plus />
            </Icon>
          </Button>
          <Popover side={isMobile ? 'left' : 'bottom'} align={isMobile ? undefined : 'start'}>
            <Menu style={{ maxHeight: 'calc(100vh - 2rem)', overflowY: 'auto' }}>
              {groupLabels.map(({ key: groupKey, label }) => {
                const groupFields = groupedFields[groupKey];
                if (!groupFields || groupFields.length === 0) return null;
                return (
                  <MenuSection key={groupKey} title={label}>
                    {groupFields.map(field => {
                      return (
                        <MenuItem key={field.name} id={field.name} onAction={handleAdd}>
                          {field.filterLabel}
                        </MenuItem>
                      );
                    })}
                  </MenuSection>
                );
              })}
              {showKf && (
                <MenuSection title={kfGroupLabel(locale)}>
                  {kfFields.map(field => (
                    <MenuItem key={field.key} id={field.key} onAction={() => handleKfAdd(field.key)}>
                      {kfLabel(field.key, locale)}
                    </MenuItem>
                  ))}
                </MenuSection>
              )}
            </Menu>
          </Popover>
        </MenuTrigger>
      </Row>
      <Column
        display={{ base: 'none', md: 'flex' }}
        border="right"
        paddingRight="3"
        marginRight="6"
      >
        <List>
          {groupLabels.map(({ key: groupKey, label }) => {
            const groupFields = groupedFields[groupKey];
            if (!groupFields || groupFields.length === 0) return null;

            return (
              <ListSection key={groupKey} title={label}>
                {groupFields.map(field => {
                  return (
                    <ListItem
                      key={field.name}
                      id={field.name}
                      onClick={() => handleAdd(field.name)}
                    >
                      {field.filterLabel}
                    </ListItem>
                  );
                })}
              </ListSection>
            );
          })}
          {showKf && (
            <ListSection title={kfGroupLabel(locale)}>
              {kfFields.map(field => (
                <ListItem key={field.key} id={field.key} onClick={() => handleKfAdd(field.key)}>
                  {kfLabel(field.key, locale)}
                </ListItem>
              ))}
            </ListSection>
          )}
        </List>
      </Column>
      <Column overflow="auto" gapY="4" style={{ contain: 'layout' }}>
        {onMatchChange && (
          <Row alignItems="center" gap>
            <Select
              label={t(labels.match)}
              value={match}
              onChange={value => onMatchChange(value as string)}
              buttonProps={{ style: { width: 150 } }}
            >
              <ListItem id="all">{t(labels.matchAll)}</ListItem>
              <ListItem id="any">{t(labels.matchAny)}</ListItem>
            </Select>
          </Row>
        )}
        {value.map((filter, index) => {
          return (
            <FilterRecord
              key={`${filter.name}-${index}`}
              websiteId={websiteId}
              type={filter.name}
              startDate={startDate}
              endDate={endDate}
              {...filter}
              onSelect={(_name, operator) => handleSelect(index, operator)}
              onRemove={() => handleRemove(index)}
              onChange={(_name, val) => handleChange(index, val)}
            />
          );
        })}
        {showKf &&
          kfFilters.map(({ filter, index }) => {
            const recordProps = {
              websiteId,
              filter,
              filters: sessionPropertyFilters,
              onChange: (nextFilter: SessionPropertyFilter) =>
                onSessionPropertyFiltersChange?.(
                  sessionPropertyFilters.map((item, i) => (i === index ? nextFilter : item)),
                ),
              onRemove: () =>
                onSessionPropertyFiltersChange?.(sessionPropertyFilters.filter((_, i) => i !== index)),
            };
            return parseKfLangFilter(filter) ? (
              <KfLangFilterRecord key={`kf-${filter.propertyName}-${index}`} {...recordProps} />
            ) : (
              <PropertyFilterRecord
                key={`kf-${filter.propertyName}-${index}`}
                source="session"
                {...recordProps}
              />
            );
          })}
        {!value.length &&
          !(showKf && kfFilters.length) &&
          (isMobile ? (
            <Row
              color="muted"
              justifyContent="center"
              width="100%"
              minHeight="70px"
              style={{ paddingTop: '24px' }}
            >
              {t(messages.nothingSelected)}
            </Row>
          ) : (
            <Empty message={t(messages.nothingSelected)} />
          ))}
      </Column>
    </Grid>
  );
}
