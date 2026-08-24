import { useState } from 'react';
import style from '../assets/styles/components/TagInput.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { faSearch } from '@fortawesome/free-solid-svg-icons';
import { TagInputProps, TAnyTag } from '../types/foodTypes';

export default function TagInput(props: TagInputProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    // #####  2. STATE  #######
    const [searchedTag, setSearchedTag] = useState<string>('');
    const setModalFlag = props.setModalFlag;
    const filterTagSet = props.filterTagSet;
    const isMobile = props.isMobile;

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####
    // #####  5. EVENT HANDLERS  #####

    function addSearchTagToTagList() {
        props.searchAddToTagList(searchedTag);
        setSearchedTag('');
    }

    function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
        setSearchedTag(event.target.value);
    }

    function handleKeyPress(event: React.KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Enter') {
            addSearchTagToTagList();
        }
    }

    function handleTagDelete(tag: TAnyTag) {
        props.removeFromTagList(tag);
    }

    function openModal() {
        setModalFlag(true);
    }

    return (
        <>
            <div className={style.searchMain}>
                <div className={style.searchList}>
                    {(Array.from(filterTagSet) || []).map((tag: TAnyTag, index: number) => {
                        return (
                            <div
                                className={style.tag}
                                key={tag.id || index}
                                onClick={() => handleTagDelete(tag)}
                            >
                                <FontAwesomeIcon icon={faXmark}></FontAwesomeIcon>
                                {isMobile
                                    ? Array.from(filterTagSet).length > 2
                                        ? Array.from(filterTagSet).length > 4
                                            ? tag.foodTag.substring(0, 3)
                                            : tag.foodTag.substring(0, 5)
                                        : tag.foodTag
                                    : tag.foodTag}
                            </div>
                        );
                    })}
                </div>

                <div className={style.searchBox}>
                    <input
                        type="text"
                        className={style.searchInput}
                        placeholder="Hľadať ..."
                        aria-label="Hľadať"
                        value={searchedTag}
                        onChange={handleChange}
                        onKeyDown={handleKeyPress}
                    />
                    <div className={style.searchButton} onClick={addSearchTagToTagList}>
                        <FontAwesomeIcon icon={faSearch}></FontAwesomeIcon>
                        <div className={style.openModalButton} onClick={openModal}></div>
                    </div>
                </div>
            </div>
        </>
    );
}
