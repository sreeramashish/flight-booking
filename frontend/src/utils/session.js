// One random id per browser tab. The server uses it to know which seat lock
// belongs to this visitor.
const KEY = 'skybooker_session';

export const getSessionId = () => {
    let id = sessionStorage.getItem(KEY);
    if (!id) {
        id = crypto.randomUUID();
        sessionStorage.setItem(KEY, id);
    }
    return id;
};
