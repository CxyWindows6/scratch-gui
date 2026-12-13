const createChannel = name => {
    if (typeof BroadcastChannel === 'undefined') {
        return null;
    }
    const channel = new BroadcastChannel(name);
    // Node's implementation keeps the process alive. Browsers do not expose this method.
    if (typeof channel.unref === 'function') {
        channel.unref();
    }
    return channel;
};

// A BroadcastChannel does not deliver messages to the object that posted them. Keep dedicated
// publishers so settings embedded in the editor window can still reach the editor's receivers.
const changeChannel = createChannel('addons-change');
const reloadChannel = createChannel('addons-reload');
const changePublisher = createChannel('addons-change');
const reloadPublisher = createChannel('addons-reload');

const postChange = message => {
    if (changePublisher) {
        changePublisher.postMessage(message);
    }
};

const postReload = () => {
    if (reloadPublisher) {
        reloadPublisher.postMessage(0);
    }
};

const addListener = (channel, listener, options) => {
    if (!channel) {
        return () => {};
    }
    channel.addEventListener('message', listener, options);
    return () => channel.removeEventListener('message', listener, options);
};

const addChangeListener = (listener, options) => addListener(changeChannel, listener, options);
const addReloadListener = (listener, options) => addListener(reloadChannel, listener, options);

export {
    addChangeListener,
    addReloadListener,
    postChange,
    postReload
};

export default {
    changeChannel,
    reloadChannel,
    changePublisher,
    reloadPublisher,
    addChangeListener,
    addReloadListener,
    postChange,
    postReload
};
