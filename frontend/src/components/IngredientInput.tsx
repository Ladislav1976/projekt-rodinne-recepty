import { useEffect, useState } from 'react';
import style from '../assets/styles/components/IngredientInput.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import {
    faTrash,
    faAngleDown,
    faPlus,
    faTrashCanArrowUp,
    faAngleUp,
} from '@fortawesome/free-solid-svg-icons';
import useDebounce from '../hooks/useDebounce';
import { useRestoreIngGroup } from '../hooks/mutations/useRestoreIngGroup';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import {
    IUnit,
    TIngredientsWithStatus,
    TGroupWithStatus,
    IIngredient,
    IngredientGroupProps,
    IngredientInputProps,
} from '../types/foodTypes';

function IngredientGroup(props: IngredientGroupProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    const axiosPrivate = useAxiosPrivate();

    // #####  2. STATE  #######
    const unitQf = props.unitQf || [];
    const group = props.group;
    const component = props.component;

    const [addedQuantity, setAddedQuantity] = useState<string>('1');

    const [addedUnit, setAddedUnit] = useState<IUnit | null>(
        unitQf[0] || { id: 0, unit: '', position: 0 }
    );

    const [addedIngredient, setAddedIngredient] = useState<IIngredient | null>(null);
    const [groupName, setGroupName] = useState<string>(group.groupName || '');
    const isHighlighted = !!props.is_deleted && props.deleted_at === group.deleted_at;

    // #####  3. API / MUTATIONS  #####
    const debouncedGroupName = useDebounce(groupName, 1000);
    const restoreIngGroup = useRestoreIngGroup(
        axiosPrivate,
        props.showMessage,
        props.setIsSaving,
        props.foodId
    );

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (!groupName) props.handleSetModalErrorMissing?.('Skupina surovín nemôže být prázdna.');
        if (debouncedGroupName !== groupName) {
            props.updateIngNameInIngredientsList?.(group, groupName);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedGroupName, groupName]);

    useEffect(() => {
        setGroupName(group.groupName);
    }, [group.groupName]);
    // #####  2. EVENT HANDLERS  #####

    function handleAddIngredients() {
        if (!addedIngredient || !addedUnit) {
            props.handleSetModalErrorMissing?.('Doplňte chýbajúce údaje pre surovinu.');
            return;
        }
        const isZeroAllowed = addedUnit.zeroAllowed === true;

        const quantityAsNumber = parseFloat(addedQuantity === '-' ? '0' : addedQuantity);

        const cleanIngredient = {
            ...addedIngredient,
            ingredient: cleanString(addedIngredient.ingredient),
        };
        if (!isZeroAllowed && !addedQuantity) {
            props.handleSetModalErrorMissing?.(
                'Táto jednotka musí obsahovať množstvo väčšie ako 0.'
            );
            return;
        }

        props.addToIngredientList?.(group, quantityAsNumber, addedUnit, cleanIngredient);
        setAddedIngredient(null);
        setAddedQuantity('1');
        setAddedUnit(unitQf[0]);
    }

    function cleanString(text: string) {
        return text.trim().replace(/\s+/g, ' ').toLowerCase();
    }
    function handleChangeIngredient(event: React.ChangeEvent<HTMLInputElement>) {
        let uniqueID = new Date().toISOString();
        const ingObj: IIngredient = {
            id: uniqueID,
            ingredient: event.target.value,
        };
        setAddedIngredient(ingObj);
    }
    function handleAddQuantity(event: React.ChangeEvent<HTMLInputElement>) {
        const qt = event.target.value.replace(',', '.');
        if (qt === '') {
            setAddedQuantity('-');
            return;
        }
        if (qt === '' || /^\d*\.?\d*$/.test(qt)) {
            setAddedQuantity(qt);
        }
    }

    function handleAddUnit(item: number) {
        const res = unitQf.find((res: IUnit) => res.id === item);
        if (res) {
            setAddedUnit(res);
        }
    }

    async function handleRestoreIngGroup() {
        props.setIsSaving?.(true);
        restoreIngGroup.mutate({
            id: group.id,
            is_deleted: group.is_deleted,
            deleted_at: props.deleted_at,
        });
    }

    return (
        <>
            <div
                className={style.ingredientContainer}
                style={{
                    backgroundColor: isHighlighted ? '#e6f4ea' : undefined,
                    border: isHighlighted ? '1px solid #34a853' : undefined,
                    boxShadow: isHighlighted ? '0 2px 4px rgba(0,0,0,0.05)' : undefined,
                }}
            >
                {component === 'viewComponent' && (
                    <div className={style.title}>
                        <p
                            style={{
                                color: isHighlighted ? 'var(--greyDark)' : undefined,
                            }}
                        >
                            {group.groupName}
                        </p>
                        {props.is_deleted && (
                            <button
                                className={style.restoreIcon}
                                onClick={handleRestoreIngGroup}
                                type="button"
                                aria-label="Obnoviť suroviny"
                                title="Obnoviť suroviny"
                                style={{
                                    display: isHighlighted ? 'none' : 'flex',
                                }}
                            >
                                <FontAwesomeIcon
                                    className={style.faTrashCan}
                                    icon={faTrashCanArrowUp}
                                />
                            </button>
                        )}
                    </div>
                )}

                {(component === 'editComponent' || component === 'newComponent') && (
                    <div className={style.ingredientInputContainer}>
                        <div className={style.title}>
                            <div className={style.groupId}>{props.index + 1}.</div>

                            <input
                                className={style.groupNameEdit}
                                id="groupName"
                                name="groupName"
                                aria-label="Existujúca skupina surovín"
                                value={groupName}
                                type="text"
                                onChange={(e) => setGroupName(e.target.value)}
                            />

                            <div className={style.upDownBox}>
                                <div className={style.upDownIcons}>
                                    <button
                                        className={style.arrow}
                                        onClick={() => {
                                            props.ingredientsGroupMove?.(group, -1);
                                        }}
                                        type="button"
                                        aria-label="Šípka hore"
                                    >
                                        <FontAwesomeIcon icon={faAngleUp}></FontAwesomeIcon>
                                    </button>
                                    <button
                                        className={style.arrow}
                                        onClick={() => {
                                            props.ingredientsGroupMove?.(group, 1);
                                        }}
                                        type="button"
                                        aria-label="Šípka dole"
                                    >
                                        <FontAwesomeIcon icon={faAngleDown}></FontAwesomeIcon>
                                    </button>
                                </div>
                                <button
                                    className={style.deleteButton}
                                    onClick={() => {
                                        props.markIngGroupAsDeleted?.(group);
                                    }}
                                    type="button"
                                    aria-label="Zmazať skupinu"
                                    title="Zmazať skupinu"
                                >
                                    <FontAwesomeIcon icon={faTrash}></FontAwesomeIcon>
                                </button>
                            </div>
                        </div>
                        <input
                            type="text"
                            className={style.quantity}
                            onKeyDown={props.qrKeyDown}
                            id="tm"
                            aria-label="Množstvo"
                            value={addedQuantity}
                            onChange={handleAddQuantity}
                        />

                        <select
                            className={style.unit}
                            aria-label="Existujúce jednotky na výber"
                            onChange={(e) => handleAddUnit(parseInt(e.target.value))}
                            value={addedUnit ? addedUnit.id : ''}
                            onKeyDown={props.unitKeyDown}
                        >
                            <option value={unitQf[0]?.id ? unitQf[0].id : ''} aria-label="Jednotka">
                                {unitQf[0]?.unit ? unitQf[0]?.unit : ''}
                            </option>
                            {(unitQf || []).slice(1).map(
                                (unit) =>
                                    unit && (
                                        <option key={unit.id} value={unit.id}>
                                            {unit.unit}
                                        </option>
                                    )
                            )}
                        </select>

                        <input
                            type="text"
                            className={style.ingredientInput}
                            aria-label="Pridať surovinu"
                            placeholder="Pridať surovinu"
                            value={addedIngredient?.ingredient ?? ''}
                            onKeyDown={props.ingKeyDown}
                            onChange={handleChangeIngredient}
                        />

                        <button
                            className={style.addIngButton}
                            onClick={handleAddIngredients}
                            type="button"
                            aria-label="Pridať surovinu"
                            title="Pridať surovinu"
                        >
                            <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                        </button>
                    </div>
                )}
                <table className={style.ingredientsTable}>
                    <thead>
                        <tr>
                            <th className={style.thQuantity}></th>
                            <th className={style.thUnit}></th>
                            <th className={style.thIngredient}></th>
                            <th className={style.thActions}></th>
                        </tr>
                    </thead>
                    <tbody>
                        {(group.ingredients || [])
                            .filter((a: { statusDelete: boolean }) => a.statusDelete === false)
                            .map((ing: TIngredientsWithStatus, index: number) => {
                                return (
                                    <tr key={index} className={style.tableRow}>
                                        <td className={style.tdQuantity}>
                                            {ing?.quantity === 0 ? '' : ing?.quantity}
                                        </td>
                                        <td className={style.tdUnit}>
                                            {ing?.units?.unit === '-' ? '' : ing?.units?.unit}
                                        </td>
                                        <td className={style.tdIngredient}>
                                            {ing?.ingredientName?.ingredient}
                                        </td>
                                        <td className={style.tdActions}>
                                            {(component === 'editComponent' ||
                                                component === 'newComponent') && (
                                                <div className={style.upDownBox}>
                                                    <div className={style.upDownIcons}>
                                                        <button
                                                            className={style.arrow}
                                                            onClick={() =>
                                                                props.ingredientMove?.(
                                                                    group,
                                                                    -1,
                                                                    ing
                                                                )
                                                            }
                                                            type="button"
                                                            aria-label="Šípka hore"
                                                        >
                                                            <FontAwesomeIcon icon={faAngleUp} />
                                                        </button>
                                                        <button
                                                            className={style.arrow}
                                                            onClick={() =>
                                                                props.ingredientMove?.(
                                                                    group,
                                                                    1,
                                                                    ing
                                                                )
                                                            }
                                                            type="button"
                                                            aria-label="Šípka dole"
                                                        >
                                                            <FontAwesomeIcon icon={faAngleDown} />
                                                        </button>
                                                    </div>
                                                    <button
                                                        className={style.deleteButton}
                                                        onClick={() =>
                                                            props.markIngredientAsDeleted?.(
                                                                group,
                                                                ing
                                                            )
                                                        }
                                                        type="button"
                                                        aria-label="Zmazať surovinu"
                                                        title="Zmazať surovinu"
                                                    >
                                                        <FontAwesomeIcon icon={faTrash} />
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                    </tbody>
                </table>
            </div>
        </>
    );
}

export default function IngredientInput(props: IngredientInputProps) {
    // #####  1. STATE  #######

    const [addedGroup, setAddedGroup] = useState<string>('');
    const [inputNewGroupIsVisible, setInputNewGroupIsVisible] = useState<boolean>(false);
    const component = props.component;
    const unitQf = props.unitsDw || [];

    // #####  2. EVENT HANDLERS  #####

    function cleanString(text: string) {
        return text.trim().replace(/\s+/g, ' ');
    }
    function handleChangeGroup(event: React.ChangeEvent<HTMLInputElement>) {
        setAddedGroup(cleanString(event.target.value));
    }

    function handleAddIngredientsGroup() {
        if (!addedGroup) {
            props.handleSetModalErrorMissing?.('Doplňte chýbajúcu skupinu surovín.');
            return;
        }
        props.addIngGroupToIngredientList?.(addedGroup);
        setAddedGroup('');
    }

    return (
        <>
            <div
                className={`${style.ingredientGroup} ${component !== 'viewComponent' ? style.edit : ''} `}
            >
                <div className={style.ingredientGroupContainer}>
                    <div className={style.title}>
                        {component !== 'viewComponent' && <p>Nová skupina surovín</p>}
                    </div>
                    {(component === 'editComponent' || component === 'newComponent') && (
                        <>
                            {component === 'editComponent' && !inputNewGroupIsVisible && (
                                <button
                                    className={style.iconGroupVisible}
                                    onClick={() => setInputNewGroupIsVisible(true)}
                                    type="button"
                                    aria-label="Pridať novú skupinu surovín"
                                    title="Pridať novú skupinu surovín"
                                >
                                    <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                                </button>
                            )}
                            {(component === 'newComponent' ||
                                (component === 'editComponent' && inputNewGroupIsVisible)) && (
                                <>
                                    <label
                                        htmlFor="newGroup"
                                        aria-label="Nová skupina surovín"
                                    ></label>
                                    <input
                                        type="text"
                                        name="newGroup"
                                        className={style.groupInput}
                                        id="newGroup"
                                        value={addedGroup}
                                        placeholder="Pridať skupinu surovín"
                                        onChange={handleChangeGroup}
                                    />
                                    <button
                                        className={style.iconAddGroup}
                                        onClick={handleAddIngredientsGroup}
                                        type="button"
                                        aria-label="Pridať skupinu"
                                        title="Pridať skupinu"
                                    >
                                        <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                                    </button>
                                </>
                            )}
                        </>
                    )}
                </div>
                <div className={style.ingredientsGroupRender}>
                    {props.ingredientsList
                        .filter((i: { statusDelete: boolean }) => i.statusDelete === false)
                        .map((group: TGroupWithStatus, index: number) => {
                            return (
                                <IngredientGroup
                                    unitQf={unitQf}
                                    group={group}
                                    key={group.id}
                                    index={index}
                                    markIngredientAsDeleted={
                                        props.markIngredientAsDeleted || (() => {})
                                    }
                                    addToIngredientList={props.addToIngredientList || (() => {})}
                                    component={component}
                                    ingredientMove={props.ingredientMove || (() => {})}
                                    ingredientsGroupMove={props.ingredientsGroupMove || (() => {})}
                                    markIngGroupAsDeleted={
                                        props.markIngGroupAsDeleted || (() => {})
                                    }
                                    handleSetModalErrorMissing={props.handleSetModalErrorMissing}
                                    updateIngNameInIngredientsList={
                                        props.updateIngNameInIngredientsList || (() => {})
                                    }
                                    is_deleted={props.is_deleted ?? false}
                                    deleted_at={props.deleted_at}
                                    foodId={props.foodId || null}
                                    showMessage={props.showMessage || (() => {})}
                                    setIsSaving={props.setIsSaving || (() => {})}
                                />
                            );
                        })}
                </div>
            </div>
        </>
    );
}
