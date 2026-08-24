import { useEffect, useState } from 'react';
import style from '../assets/styles/pages/UserProfile.module.css';
import ChangePassword from '../components/ChangePassword';
import { useAuthStore } from '../zustand/useAuthStore';
import { useAppStore } from '../zustand/useAppStore';
import useAxiosPrivate from '../hooks/useAxiosPrivate';
import { useUser } from '../hooks/queries/useUser';
import { useParams } from '@tanstack/react-router';
import Modal from '../modals/Modal';
import SaveLoading from '../reports/SaveLoading';
import ModalMessage from '../modals/ModalMessage';
import Message from '../reports/Message';
import ChangeUserProfile from '../components/ChangeUserProfile';
import Confirm from '../reports/Confirm';
import { usePutUser } from '../hooks/mutations/usePutUser';
import PanelUserProfile from '../components/PanelUserProfile';
import UserCard from '../components/UserCard';
import { ISetSocMedia, ISocMedia } from '../types/foodTypes';

export default function UserProfile() {
    // #####  1. DATA HOOKS & ROUTING  #####
    const controller = new AbortController();
    const axiosPrivate = useAxiosPrivate();
    const auth = useAuthStore();
    const token = auth?.accessToken || '';

    const { id } = useParams({
        from: '/persist/persist-layout/authenticated/users-layout/user-profile/$id',
    });
    const { errMsg, setErrMsg } = useAppStore();

    // #####  2. STATE  #######
    const [activeTab, setActiveTab] = useState<string>('userCard');
    const [modalLoadingFlag, setModalLoadingFlag] = useState<boolean>(false);
    const [modalMessageFlag, setModalMessageFlag] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');
    const [modalDeleteFlag, setModalDeleteFlag] = useState<boolean>(false);

    const [isError, setIsError] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [itemToDelete, setItemToDelete] = useState<string>('');
    const [addedSocMedia, setAddedSocMedia] = useState<number | null>(null);
    const [socMediaUrl, setSocMediaUrl] = useState<string>('');
    const [socMediaSet, setSocMediaSet] = useState<Set<ISetSocMedia>>(new Set([]));

    const [images, setImages] = useState<File[]>([]);
    const [imageDefault, setImageDefault] = useState<{
        image: string;
        imageForBackEnd: File | null;
    }>({
        image: '',
        imageForBackEnd: null,
    });
    const [imageContainer, setImageContainer] = useState<{
        image: string;
        imageForBackEnd: File | null;
    }>({
        image: '',
        imageForBackEnd: null,
    });

    // #####  3. API / MUTATIONS  #####

    const putUser = usePutUser({
        axiosPrivate,
        controller,
        token,
        setModalLoadingFlag,
        handlePutUserResponse,
    });

    const userQf = useUser(id, isSaving, axiosPrivate, token);

    // #####  4. USE_EFFECTS  #####

    useEffect(() => {
        if (errMsg) {
            showMessage(errMsg, true, () => setActiveTab('userCard'));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errMsg]);

    useEffect(() => {
        setImageDefault({ image: userQf?.data?.avatar || '', imageForBackEnd: null });

        setImageContainer({
            image: userQf?.data?.avatar || '',
            imageForBackEnd: null,
        });
        setSocMediaSet(
            userQf?.data?.social_links.map((a: ISetSocMedia) => {
                return { ...a, isDeleted: false };
            })
        );
    }, [userQf?.data]);

    useEffect(() => {
        if (images.length < 1) return;

        const image = images[0];
        const previewUrl = URL.createObjectURL(image);

        (images || []).forEach((image: File) => {
            setImageContainer({
                image: previewUrl,
                imageForBackEnd: image,
            });
            if (!imageDefault) {
                setImageDefault({ image: userQf?.data?.avatar, imageForBackEnd: null });
            }
        });
        return () => URL.revokeObjectURL(previewUrl);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [images]);

    // #####  5. EVENT HANDLERS  #####

    function handlePswChangeSuccess(message: string, isError: boolean) {
        setIsSaving(false);
        setModalLoadingFlag(false);

        showMessage(message, isError, () => setActiveTab('userCard'));
    }

    function showMessage(message: string, isError: boolean, setActiveTab?: () => void) {
        setIsError(isError);
        setMessage(message);
        setModalMessageFlag(true);
        if (!isError) {
            setTimeout(() => {
                setMessage('');
                setErrMsg('');
                setModalMessageFlag(false);
                if (setActiveTab) {
                    setActiveTab();
                }
            }, 3000);
        }
    }
    function handleCloseModalMessage() {
        setMessage('');
        setErrMsg('');
        setModalMessageFlag(false);
    }

    function handleItemToDelete(message: string, itemToDelete: string) {
        setItemToDelete(itemToDelete);
        setMessage(message);
        setModalDeleteFlag(true);
    }

    function handlePutUserResponse(isError: boolean) {
        setImageContainer({ image: userQf?.data?.avatar, imageForBackEnd: null });
        setImageDefault({
            image: '',
            imageForBackEnd: null,
        });
        setImages([]);
        setItemToDelete('');

        if (isError) {
            setSocMediaSet((prevSet) => {
                const items = Array.from(prevSet);
                const newItems = items.map((item) => ({ ...item, isDeleted: false }));
                return new Set(newItems);
            });
            showMessage(`Záznam sa nepodarilo uložiť`, true, () => setActiveTab('userCard'));
        } else {
            showMessage(`Záznam bol uložený`, false, () => setActiveTab('userCard'));
        }
    }
    function ensureArray(data: any | any[]) {
        if (!data) return [];
        if (Array.isArray(data)) return data;
        return [data];
    }

    function makePlatformToDelete(platform: ISocMedia) {
        setSocMediaSet((prevSet) => {
            const items = Array.from(prevSet);
            const newItems = items.map((item) =>
                item.platform === platform.id ? { ...item, isDeleted: true } : item
            );
            return new Set(newItems);
        });
        handleItemToDelete(
            `Vaša sociálna sieť ${platform.social_media} bude natrvalo vymazaná. `,
            'Platform'
        );
    }

    function handleSubmit(event?: React.SubmitEvent<HTMLFormElement>) {
        if (event) {
            event.preventDefault();
        }
        if (!userQf?.data?.id) {
            setModalLoadingFlag(false);
            return;
        }
        if (imageDefault) {
            const imagesArray = ensureArray(imageContainer);
            const res = imagesArray[0];

            let form = new FormData();

            Array.from(socMediaSet ?? [])
                .filter((f) => f.isDeleted !== true)
                .forEach((item, index) => {
                    form.append(`social_links[${index}]platform`, item.platform!.toString());
                    form.append(`social_links[${index}]url_platform`, item.url_platform);
                });

            if (res && res.imageForBackEnd) {
                form.append('avatar', res.imageForBackEnd);
                form.append(
                    'upload_folder',
                    `${userQf?.data?.id}-${userQf?.data?.first_name || 'user'}-${userQf?.data?.last_name || 'profile'}`
                );
            }
            if (itemToDelete === 'Profile Image') {
                form.append('avatar', '');
            }

            const formdataPut = {
                id: userQf?.data?.id,
                userForm: form,
            };

            putUser.mutate(formdataPut);
        }
    }
    function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
        if (e.target.files) {
            setImages([...e.target.files]);
        }
    }

    function handleResetToOriginal() {
        setImageContainer(imageDefault);
        setImages([]);
        setErrMsg('');
    }
    type SocialMediaNetwork = 'facebook' | 'instagram' | 'linkedin' | 'twitter';
    function validateSocialMediaLink(socialMedia: ISetSocMedia) {
        const patterns: Record<SocialMediaNetwork, RegExp> = {
            facebook: /^(https?:\/\/)?(www\.)?facebook\.com\/.+/i,
            instagram: /^(https?:\/\/)?(www\.)?instagram\.com\/.+/i,
            linkedin: /^(https?:\/\/)?(www\.)?linkedin\.com\/.+/i,
            twitter: /^(https?:\/\/)?(www\.)?x\.com\/.+/i,
        };
        const foundPlatform = (userQf?.data?.available_social_media || []).find(
            (a: ISocMedia) => a.id === socialMedia.platform
        );

        const networkKey = foundPlatform?.social_media?.toLowerCase() as SocialMediaNetwork;
        const pattern = patterns[networkKey];
        return pattern ? pattern.test(socialMedia.url_platform) : true;
    }

    function handleUploadSocMedia(socialMedia: ISetSocMedia) {
        if (!socialMedia.platform || !socialMedia.url_platform) {
            showMessage('Doplňte chýbajúcu adresu', true, () => setActiveTab('userCard'));
            setAddedSocMedia(null);
            setSocMediaUrl('');
            return;
        }

        if (!validateSocialMediaLink(socialMedia)) {
            showMessage(
                'Neplatný formát! Prosím, vložte kompletnú adresu Vášho profilu na sociálnej sieti.',
                true,
                () => setActiveTab('userCard')
            );
            setAddedSocMedia(null);
            setSocMediaUrl('');
            return;
        }
        const isDuplicate = Array.from(socMediaSet ?? []).some(
            (item) => item.platform === socialMedia.platform
        );

        if (isDuplicate) {
            showMessage('Táto sociálna sieť už bola pridaná.', true, () =>
                setActiveTab('userCard')
            );
            setAddedSocMedia(null);
            setSocMediaUrl('');
            return;
        }
        setSocMediaSet((prevSet) => {
            const newSet = new Set(prevSet);
            newSet.add(socialMedia);
            return newSet;
        });
        setAddedSocMedia(null);
        setSocMediaUrl('');
    }

    function titleSwitch(activeTab: string): React.ReactNode {
        switch (activeTab) {
            case 'userCard':
                return (
                    <p>
                        PROFILOVÁ <br /> KARTA
                    </p>
                );
            case 'userEditCard':
                return (
                    <p>
                        OSOBNÉ <br />
                        ÚDAJE
                    </p>
                );
            case 'changePassword':
                return (
                    <p>
                        ZMENA <br />
                        HESLA
                    </p>
                );

            default:
                return false;
        }
    }

    return (
        <>
            <div className={style.main}>
                <div className={style.layerMain}>
                    <div className={style.userProfile}>
                        {auth?.userRes?.id === Number(id) && (
                            <PanelUserProfile activeTab={activeTab} setActiveTab={setActiveTab} />
                        )}
                        <div className={style.userProfileContent}>
                            <div className={style.title}>{titleSwitch(activeTab)} </div>

                            {activeTab === 'changePassword' && (
                                <ChangePassword
                                    userQf={userQf?.data}
                                    setIsSaving={setIsSaving}
                                    showMessage={showMessage}
                                    handlePswChangeSuccess={handlePswChangeSuccess}
                                    setModalLoadingFlag={setModalLoadingFlag}
                                />
                            )}
                            {activeTab === 'userEditCard' && (
                                <ChangeUserProfile
                                    userQf={userQf?.data}
                                    handleSubmit={handleSubmit}
                                    imageContainer={imageContainer}
                                    images={images}
                                    handleResetToOriginal={handleResetToOriginal}
                                    handleItemToDelete={handleItemToDelete}
                                    handleImageChange={handleImageChange}
                                    addedSocMedia={addedSocMedia}
                                    setAddedSocMedia={setAddedSocMedia}
                                    socMediaUrl={socMediaUrl}
                                    setSocMediaUrl={setSocMediaUrl}
                                    handleUploadSocMedia={handleUploadSocMedia}
                                    socMediaSet={socMediaSet}
                                    makePlatformToDelete={makePlatformToDelete}
                                />
                            )}
                            {activeTab === 'userCard' && (
                                <UserCard userQf={userQf?.data} socMediaSet={socMediaSet} />
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <Modal visible={modalDeleteFlag} setModalFlag={setModalDeleteFlag}>
                <Confirm
                    setModalLoadingFlag={setModalLoadingFlag}
                    setModalDeleteFlag={setModalDeleteFlag}
                    message={message}
                    do={handleSubmit}
                    isSaving={isSaving}
                    setIsSaving={setIsSaving}
                    cancel={() => setModalDeleteFlag(false)}
                    onCancel={'Zrušiť'}
                    onConfirm={'Vymazať'}
                    isDelete={true}
                ></Confirm>
            </Modal>

            <Modal visible={modalLoadingFlag} setModalFlag={setModalLoadingFlag}>
                <SaveLoading />
            </Modal>
            <ModalMessage visible={modalMessageFlag} setModalFlag={setModalMessageFlag}>
                <Message
                    item={message}
                    isError={isError}
                    setModalFlag={handleCloseModalMessage}
                ></Message>
            </ModalMessage>
        </>
    );
}
