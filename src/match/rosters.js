let duelMatchState = null;

function computeCasualOpponent() {
    if (NEW_LOBBY) {
        const q = podCasualMate(currentLobbyPod);
        if (!q || !q.remoteOccupantIds || !q.remoteOccupantIds.length) return null;
        return { id: q.remoteOccupantIds[0], pod: q };
    }
    const occupants = [];
    for (const pod of lobbyPods) {
        if (isTeamPod(pod) || pod.isBot) continue;
        if (pod === currentLobbyPod) {
            occupants.push({ id: localPlayerId, pod });
        } else if (pod.remoteOccupantIds && pod.remoteOccupantIds.length > 0) {
            occupants.push({ id: pod.remoteOccupantIds[0], pod });
        }
    }
    occupants.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const myIndex = occupants.findIndex((o) => o.id === localPlayerId);
    if (myIndex < 0) return null;
    const partnerIndex = myIndex % 2 === 0 ? myIndex + 1 : myIndex - 1;
    if (partnerIndex < 0 || partnerIndex >= occupants.length) return null;
    return occupants[partnerIndex];
}

function compute2v2Roster(myPod) {
    const partner = find2v2PartnerPod(myPod);
    if (!partner) return null;

    const idsOf = (pod) => {
        const ids = (pod.remoteOccupantIds || []).slice();
        if (pod === myPod) ids.push(localPlayerId);
        ids.sort();
        return ids;
    };
    const myIds = idsOf(myPod);
    const partnerIds = idsOf(partner);
    if (myIds.length !== 2 || partnerIds.length !== 2) return null;
    const teams = {};

    myIds.forEach((id) => {
        teams[id] = myPod.teamSlot;
    });
    partnerIds.forEach((id) => {
        teams[id] = partner.teamSlot;
    });
    const participants = Object.keys(teams).sort();
    return { teams, participants, key: participants.join('|'), partner };
}

function compute2v1Roster(myPod) {
    let partner = null;
    for (const other of lobbyPods)
        if (other !== myPod && other.is2v1 && other.groupId === myPod.groupId) partner = other;
    if (!partner) return null;
    const idsOf = (pod) => {
        const ids = (pod.remoteOccupantIds || []).slice();
        if (pod === myPod) ids.push(localPlayerId);
        ids.sort();
        return ids;
    };
    const podA = myPod.teamSlot === 'A' ? myPod : partner,
        podB = myPod.teamSlot === 'A' ? partner : myPod;
    const aIds = idsOf(podA),
        bIds = idsOf(podB);
    if (aIds.length !== 2 || bIds.length !== 1) return null;
    const teams = {};
    aIds.forEach((id) => {
        teams[id] = 'A';
    });
    bIds.forEach((id) => {
        teams[id] = 'B';
    });
    const participants = Object.keys(teams).sort();
    return { teams, participants, key: participants.join('|'), partner };
}

function compute2v2v2Roster(myPod) {
    const group = lobbyPods.filter((p) => p.is2v2v2 && p.groupId === myPod.groupId);
    if (group.length !== 3) return null;
    const teams = {};
    for (const pod of group) {
        const ids = (pod.remoteOccupantIds || []).slice();
        if (pod === myPod) ids.push(localPlayerId);
        if (ids.length !== 2) return null;
        ids.forEach((id) => {
            teams[id] = pod.teamSlot;
        });
    }
    const participants = Object.keys(teams).sort();
    const others = group.filter((p) => p !== myPod);
    return { teams, participants, key: participants.join('|'), partner: others[0], partners: others };
}

function compute3v2Roster(myPod) {
    const group = lobbyPods.filter((p) => p.is3v2 && p.groupId === myPod.groupId);
    if (group.length !== 2) return null;
    const teams = {};
    for (const pod of group) {
        const ids = (pod.remoteOccupantIds || []).slice();
        if (pod === myPod) ids.push(localPlayerId);
        if (ids.length !== pod.maxCapacity) return null;
        ids.forEach((id) => {
            teams[id] = pod.teamSlot;
        });
    }
    const participants = Object.keys(teams).sort();
    return { teams, participants, key: participants.join('|'), partner: group.find((p) => p !== myPod) };
}

function compute3v3Roster(myPod) {
    const group = lobbyPods.filter((p) => p.is3v3 && p.groupId === myPod.groupId);
    if (group.length !== 2) return null;
    const teams = {};
    for (const pod of group) {
        const ids = (pod.remoteOccupantIds || []).slice();
        if (pod === myPod) ids.push(localPlayerId);
        if (ids.length !== 3) return null;
        ids.forEach((id) => {
            teams[id] = pod.teamSlot;
        });
    }
    const participants = Object.keys(teams).sort();
    const others = group.filter((p) => p !== myPod);
    return { teams, participants, key: participants.join('|'), partner: others[0], partners: others };
}
