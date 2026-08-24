import style from '../assets/styles/components/UserSettings.module.css';
import default_image from '../image/user_image.png';
import { UserCardProps } from '../types/foodTypes';

const AVAILABLE_ROLES = [
    { role: 'Admin', viewRole: 'Admin' },
    { role: 'User_readOnly', viewRole: 'Read' },
    { role: 'User_edit', viewRole: 'Self Edit' },
    { role: 'Editor', viewRole: 'Edit' },
];
export default function UserSettings({
    userCard,
    closeModal,
    handleUpdateStatus,
    handleUpdateRole,
    handlePostRole,
    status,
    role,
    firstName,
    setFirstName,
    lastName,
    setLastName,
}: UserCardProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    // #####  2. STATE  #######

    // #####  3. API / MUTATIONS  #####

    // #####  4. USE_EFFECTS  #####

    // #####  5. EVENT HANDLERS  #####

    const adminRole = AVAILABLE_ROLES[0];
    const otherRoles = AVAILABLE_ROLES.slice(1);

    return (
        <div className={style.main} key={userCard?.id}>
            <h4>Základné údaje</h4>
            <form className={style.form} onSubmit={handlePostRole}>
                <div className={style.user_info}>
                    <div className={style.user_photo}>
                        <img
                            src={userCard?.avatar || default_image}
                            loading="eager"
                            fetchPriority="high"
                            alt="Profilová fotka"
                            onError={(e) => {
                                e.currentTarget.src = default_image;
                            }}
                        />
                    </div>
                    <div className={style.user_details}>
                        <table>
                            <tbody>
                                <tr>
                                    <th>
                                        <label htmlFor="first_name">Meno</label>
                                    </th>

                                    <td colSpan={2}>
                                        <input
                                            key="text"
                                            type="text"
                                            className={style.input}
                                            autoComplete="given-name"
                                            id="first_name"
                                            value={firstName}
                                            onChange={(e) => setFirstName(e.target.value)}
                                            required
                                        />
                                    </td>
                                </tr>
                                <tr>
                                    <th>
                                        <label htmlFor="first_name">Priezvisko</label>
                                    </th>

                                    <td colSpan={2}>
                                        <input
                                            key="text"
                                            type="text"
                                            className={style.input}
                                            autoComplete="family-name"
                                            id="last_name"
                                            value={lastName}
                                            onChange={(e) => setLastName(e.target.value)}
                                            required
                                        />
                                    </td>
                                </tr>
                                <tr>
                                    <th>E-mail</th>
                                    <td colSpan={2}>{userCard?.email}</td>
                                </tr>
                                <tr>
                                    <th>Receptov</th>
                                    <td colSpan={2}>{userCard?.foods_count}</td>
                                </tr>
                                <tr>
                                    <th>Stav účtu</th>
                                    <td colSpan={2}>
                                        <div className={style.status_container}>
                                            <label className={style.switch}>
                                                <input
                                                    type="checkbox"
                                                    aria-label={status ? 'Aktívny' : 'Neaktívny'}
                                                    checked={status}
                                                    disabled={role === 'Admin'}
                                                    onChange={handleUpdateStatus}
                                                />
                                                <span
                                                    className={style.slider}
                                                    style={{
                                                        cursor:
                                                            role === 'Admin'
                                                                ? 'context-menu'
                                                                : 'pointer',
                                                    }}
                                                ></span>
                                            </label>
                                            <span
                                                className={style.status_text}
                                                style={{
                                                    color: status ? 'rgb(1, 168, 1)' : '#999',
                                                }}
                                            >
                                                {status ? 'Aktívny' : 'Neaktívny'}
                                            </span>
                                        </div>
                                    </td>
                                </tr>

                                <tr>
                                    <th rowSpan={AVAILABLE_ROLES.length}>Profil:</th>
                                    <th>{adminRole.viewRole}</th>
                                    <td>
                                        <div className={style.status_container}>
                                            <label className={style.switch}>
                                                <input
                                                    type="checkbox"
                                                    aria-label={
                                                        role === adminRole.role
                                                            ? 'Aktívny'
                                                            : 'Neaktívny'
                                                    }
                                                    checked={role === adminRole.role}
                                                    disabled={adminRole.role === 'Admin'}
                                                    onChange={() =>
                                                        handleUpdateRole(adminRole.role)
                                                    }
                                                />
                                                <span
                                                    className={style.slider}
                                                    style={{
                                                        cursor: 'context-menu',
                                                        backgroundColor:
                                                            role === adminRole.role
                                                                ? 'rgba(1, 168, 1, 0.36)'
                                                                : '#99999933',
                                                    }}
                                                ></span>
                                            </label>
                                            <span
                                                className={style.status_text}
                                                style={{
                                                    color:
                                                        role === adminRole.role
                                                            ? 'rgba(1, 168, 1, 0.36)'
                                                            : '#99999933',
                                                }}
                                            >
                                                {role === adminRole.role ? 'Aktívny' : 'Neaktívny'}
                                            </span>
                                        </div>
                                    </td>
                                </tr>

                                {otherRoles.map((r) => (
                                    <tr key={r.role}>
                                        <th>{r.viewRole}</th>
                                        <td>
                                            <div className={style.status_container}>
                                                <label className={style.switch}>
                                                    <input
                                                        type="checkbox"
                                                        aria-label={
                                                            role === r.role
                                                                ? 'Aktívny'
                                                                : 'Neaktívny'
                                                        }
                                                        checked={role === r.role}
                                                        onChange={() => handleUpdateRole(r.role)}
                                                    />
                                                    <span
                                                        className={style.slider}
                                                        style={{
                                                            cursor:
                                                                role === 'Admin'
                                                                    ? 'context-menu'
                                                                    : 'pointer',
                                                            backgroundColor:
                                                                role === r.role
                                                                    ? 'rgb(1, 168, 1)'
                                                                    : '#999',
                                                        }}
                                                    ></span>
                                                </label>
                                                <span
                                                    className={style.status_text}
                                                    style={{
                                                        color:
                                                            role === r.role
                                                                ? 'rgb(1, 168, 1)'
                                                                : '#999',
                                                    }}
                                                >
                                                    {role === r.role ? 'Aktívny' : 'Neaktívny'}
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className={style.button_container}>
                    <button
                        type="button"
                        className={`${style.button} ${style.cancel}`}
                        onClick={closeModal}
                    >
                        Zrušiť
                    </button>
                    <button type="submit" className={`${style.button} ${style.save}`}>
                        Uložiť
                    </button>
                </div>
            </form>
        </div>
    );
}
