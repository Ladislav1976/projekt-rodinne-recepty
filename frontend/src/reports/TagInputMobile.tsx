import { useState } from 'react';
import style from '../assets/styles/modals/ModalInputMobile.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { faSearch } from '@fortawesome/free-solid-svg-icons';
import { TagInputProps } from '../types/foodTypes';

export default function TagInputMobile(props: TagInputProps) {
    // #####  1. DATA HOOKS & ROUTING  #####
    // #####  2. STATE  #######

    const [searchedTag, setSearchedTag] = useState<string>('');
    // const filterTagSet = props.filterTagSet;

    // #####  3. API / MUTATIONS  #####
    // #####  4. USE_EFFECTS  #####
    // #####  5. EVENT HANDLERS  #####

    function addSearchTagToTagList() {
        if (searchedTag.trim() === '') return;
        props.searchAddToTagList(searchedTag);
        setSearchedTag('');
        props.setModalFlag(false);
    }

    function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
        setSearchedTag(event.target.value);
    }

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            addSearchTagToTagList();
        }
    };

    return (
        <>
            <div className={style.searchMain}>
                <div className={style.searchBoxMobile}>
                    <input
                        type="text"
                        className={style.searchInputMobile}
                        placeholder="Hľadať ..."
                        aria-label="Hľadať"
                        value={searchedTag}
                        onChange={handleChange}
                        onKeyDown={handleKeyDown}
                    />
                    <div className={style.searchButtonMobile} onClick={addSearchTagToTagList}>
                        <FontAwesomeIcon icon={faSearch}></FontAwesomeIcon>
                    </div>
                </div>
            </div>
        </>
    );
}
