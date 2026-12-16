#!/usr/bin/env python3
"""Builds database.rules.json (Firebase Realtime Database security rules).

Run:  python3 tools/build-rules.py
The rules are long and repetitive, so they are generated from the helpers below.
"""
import json, os

ME = "root.child('sessions').child(auth.uid).child('id').val()"
# A signed-in account that is not banned by an app admin
SIGNED = ("(auth != null && root.child('sessions').child(auth.uid).child('id').isString()"
          " && !root.child('bans').child(root.child('sessions').child(auth.uid).child('id').val()).exists())")
ID_RE = "/^[a-z0-9]{1,32}$/"
RESERVED = "/^(null|undefined|true|false|group|favorites)$/"


OWNER_ADMIN = "bot1"


def is_me(x):
    return f"({SIGNED} && {ME} == {x})"


def member(g):
    return f"({SIGNED} && root.child('groups').child({g}).child('members').child({ME}).exists())"


def chat_ok(c):
    """Access to a chat by its message path: favorites_<me>, group_<id> (members) or <a>_<b> (the two users)."""
    return (f"({SIGNED} && ({c} == 'favorites_' + {ME}"
            f" || ({c}.beginsWith('group_') && {member(c)})"
            f" || (!{c}.beginsWith('group_') && !{c}.beginsWith('favorites_')"
            f" && ({c}.beginsWith({ME} + '_') || {c}.endsWith('_' + {ME})))))")


def chat_node(var):
    return {"$" + var: {".read": chat_ok("$" + var), ".write": chat_ok("$" + var)}}


SID = "newData.child('id').val()"
CODE_OK = (f"(root.child('loginTry').child({SID}).child('by').val() == auth.uid"
           f" && root.child('loginThrottle').child({SID}).child('at').val() > now - 60000"
           f" && (root.child('secrets').child({SID}).child('code').val() == root.child('loginTry').child({SID}).child('code').val()"
           f" || (!root.child('secrets').child({SID}).exists()"
           f" && root.child('users').child({SID}).child('loginCode').val() == root.child('loginTry').child({SID}).child('code').val())))")
RECOVERY_OK = (f"(root.child('loginTry').child({SID}).child('by').val() == auth.uid"
               f" && root.child('loginThrottle').child({SID}).child('at').val() > now - 60000"
               f" && root.child('secrets').child({SID}).child('recovery').isString()"
               f" && root.child('secrets').child({SID}).child('recovery').val() == root.child('loginTry').child({SID}).child('key').val())")
NEW_ACCOUNT = (f"(!root.child('secrets').child({SID}).exists()"
               f" && (!root.child('nickOwners').child({SID}).exists() || root.child('nickOwners').child({SID}).val() == {SID})"
               f" && !root.child('users').child({SID}).child('loginCode').exists()"
               f" && newData.parent().parent().child('secrets').child({SID}).child('code').exists())")
LINK_OK = (f"(newData.child('link').isString()"
           f" && root.child('linkTokens').child({SID}).child(newData.child('link').val()).child('at').val() > now - 600000)")

ADMIN = f"({SIGNED} && ({ME} == '{OWNER_ADMIN}' || root.child('appAdmins').child({ME}).val() == true))"
# A nickname nobody uses as an account id
FREE_NICK = ("(!root.child('users').child($n).child('nick').exists() && !root.child('secrets').child($n).exists()"
             " && !root.child('users').child($n).child('loginCode').exists())")

T = "data.child('at').val()"
N = "data.child('n').val()"
THROTTLE = (
    "auth != null && $id.matches(" + ID_RE + ") && newData.child('at').val() == now && ("
    "((!data.exists() || data.child('since').val() < now - 3600000)"
    " && newData.child('n').val() == 1 && newData.child('since').val() == now)"
    " || (data.exists() && data.child('since').val() >= now - 3600000"
    f" && newData.child('n').val() == {N} + 1 && newData.child('since').val() == data.child('since').val()"
    f" && (({N} < 5 && {T} < now - 2000) || ({N} < 15 && {T} < now - 20000) || {T} < now - 120000)))")

GROUP_WRITE = (
    f"{SIGNED} && $gid.beginsWith('group_') && ("
    f"(!data.exists() && newData.child('owner').val() == {ME} && newData.child('members').child({ME}).exists())"
    f" || (data.exists() && (data.child('owner').val() == {ME} || data.child('admins').child({ME}).exists())))")

JOIN_OK = (f"newData.val() == true && root.child('groups').child($gid).child('inviteToken').isString()"
           f" && root.child('groups').child($gid).child('inviteToken').val()"
           f" == newData.parent().parent().parent().parent().child('joinTokens').child($gid).child($uid).val()")

CALL_PARTY = f"(data.child('caller').val() == {ME} || data.child('callee').val() == {ME})"
ROOM_OLD = member("data.child('groupId').val()")
ROOM_NEW = member("newData.child('groupId').val()")

rules = {
    ".read": False,
    ".write": False,

    # Which account each signed-in device (Firebase Auth user) is logged into
    "sessions": {
        "$authUid": {
            ".read": "auth != null && auth.uid == $authUid",
            ".write": (f"auth != null && ((auth.uid == $authUid && newData.exists() && ({CODE_OK} || {RECOVERY_OK} || {NEW_ACCOUNT} || {LINK_OK}))"
                       f" || (!newData.exists() && (auth.uid == $authUid || data.child('id').val() == {ME})))"),
            ".validate": f"newData.child('id').isString() && newData.child('id').val().matches({ID_RE}) && !newData.child('id').val().matches({RESERVED})",
        }
    },

    # Access codes: never readable by others, checked only inside these rules
    "secrets": {
        "$id": {
            ".read": is_me("$id"),
            ".write": (f"newData.exists() && $id.matches({ID_RE}) && !$id.matches({RESERVED}) && ({is_me('$id')}"
                       f" || (auth != null && !data.exists() && !root.child('users').child($id).child('loginCode').exists()"
                       f" && newData.parent().parent().child('sessions').child(auth.uid).child('id').val() == $id))"),
            ".validate": "newData.hasChildren(['code'])",
            "code": {".validate": "newData.isString() && newData.val().matches(/^[0-9]{4,8}$/)"},
            "recovery": {".validate": "newData.isString() && newData.val().matches(/^[A-Z0-9-]{8,48}$/)"},
            "$other": {".validate": False},
        }
    },
    "loginThrottle": {
        "$id": {
            ".read": "auth != null",
            ".write": THROTTLE,
            "$other": {".validate": "$other == 'at' || $other == 'n' || $other == 'since'"},
        }
    },
    "loginTry": {
        "$id": {
            ".read": False,
            ".write": "auth != null && newData.child('by').val() == auth.uid && newData.parent().parent().child('loginThrottle').child($id).child('at').val() == now",
            ".validate": "newData.hasChild('by') && (newData.hasChild('code') || newData.hasChild('key'))",
            "by": {".validate": "newData.val() == auth.uid"},
            "code": {".validate": "newData.isString() && newData.val().matches(/^[0-9]{1,8}$/)"},
            "key": {".validate": "newData.isString() && newData.val().matches(/^[A-Z0-9-]{8,48}$/)"},
            "$o": {".validate": False},
        }
    },
    # "Log in from another device": a new device asks, a device already in the account approves
    # by writing a one-time link token into the request (the session rule accepts that token)
    "loginRequests": {
        "$id": {
            ".read": is_me("$id"),
            "$req": {
                ".read": "auth != null && auth.uid == $req",
                ".write": (f"auth != null && $id.matches({ID_RE}) && ("
                           f"(auth.uid == $req && (!newData.exists() || (!newData.child('token').exists() && newData.child('at').val() == now"
                           f" && newData.parent().parent().parent().child('loginThrottle').child($id).child('at').val() == now)))"
                           f" || {is_me('$id')})"),
                ".validate": "newData.child('at').isNumber() && newData.child('device').isString() && newData.child('device').val().length <= 80",
                "token": {".validate": "newData.isString() && newData.val().matches(/^[a-z0-9]{16,48}$/)"},
                "at": {}, "device": {},
                "$o": {".validate": False},
            }
        }
    },
    "linkTokens": {
        "$id": {
            "$token": {
                ".read": False,
                ".write": f"{is_me('$id')} && $token.matches(/^[a-z0-9]{{16,48}}$/) && (!newData.exists() || newData.child('at').val() == now)",
            }
        }
    },

    "users": {
        ".read": ADMIN,  # app admins (bot1) see every account for moderation
        "$uid": {
            ".read": is_me("$uid"),
            ".write": f"{is_me('$uid')} || {ADMIN}",
            "nick": {".read": "auth != null"},
            "avatar": {".read": "auth != null"},
            "bio": {".read": "auth != null"},
            "online": {".read": "auth != null"},
            "lastSeen": {".read": "auth != null"},
            "chats": {
                "$cid": {
                    # The other person writes typing/unread/last message into my entry about them;
                    # group members update each other's entry for that group
                    ".read": f"{is_me('$cid')} || ($cid.beginsWith('group_') && {member('$cid')})",
                    ".write": f"{is_me('$cid')} || ($cid.beginsWith('group_') && {member('$cid')})",
                }
            },
            "incomingCall": {
                ".write": (f"{SIGNED} && ((newData.isString() && root.child('callSessions').child(newData.val()).child('caller').val() == {ME})"
                           f" || (!newData.exists() && data.isString() && (root.child('callSessions').child(data.val()).child('caller').val() == {ME}"
                           f" || root.child('callSessions').child(data.val()).child('callee').val() == {ME})))"),
            },
        }
    },

    # Changed nicknames: nickOwners/<new nick in lower case> = account id, so the new nick logs in
    "nickOwners": {
        "$n": {
            ".read": "auth != null",
            ".write": (f"{SIGNED} && $n.matches({ID_RE}) && !$n.matches({RESERVED}) && ("
                       f"(newData.val() == {ME} && (!data.exists() || data.val() == {ME}) && ($n == {ME} || {FREE_NICK}))"
                       f" || (!newData.exists() && data.val() == {ME}))"),
        }
    },

    # App admins (bot1 always is one) and accounts they banned
    "appAdmins": {
        ".read": "auth != null",
        # only bot1 appoints admins
        "$uid": {".write": f"{SIGNED} && {ME} == '{OWNER_ADMIN}' && $uid != '{OWNER_ADMIN}'", ".validate": "newData.val() == true"},
    },
    "bans": {
        ".read": ADMIN,
        "$uid": {
            ".read": "auth != null",
            ".write": f"{ADMIN} && $uid != '{OWNER_ADMIN}' && $uid != {ME}",
            ".validate": "newData.child('at').val() == now && newData.child('by').val() == " + ME,
        }
    },

    # Public directory for search: nickname and bio only
    "userIndex": {
        ".read": "auth != null",
        "$uid": {
            ".write": is_me("$uid"),
            ".validate": "newData.child('nick').isString() && newData.child('nick').val().length <= 40",
            "nick": {".validate": "newData.isString()"},
            "bio": {".validate": "newData.isString() && newData.val().length <= 100"},
            "$other": {".validate": False},
        }
    },

    "messages": {".read": ADMIN, "$cid": {".read": chat_ok("$cid"), ".write": f"{chat_ok('$cid')} || {ADMIN}", ".indexOn": ["from"]}},
    "pins": chat_node("cid"),
    "chatSettings": chat_node("cid"),
    "chatWallpapers": chat_node("cid"),

    "groups": {
        ".read": ADMIN,
        "$gid": {
            ".read": f"{member('$gid')} || {ADMIN}",
            ".write": f"({GROUP_WRITE}) || {ADMIN}",
            # Shown on invite links before joining
            "name": {".read": "auth != null"},
            "avatar": {".read": "auth != null"},
            "isChannel": {".read": "auth != null"},
            "members": {
                "$uid": {
                    ".read": is_me("$uid"),
                    # Leave, or join with the invite token (written to joinTokens in the same update)
                    ".write": f"{is_me('$uid')} && (!newData.exists() || ({JOIN_OK}))",
                }
            },
            "admins": {"$uid": {".write": f"{is_me('$uid')} && !newData.exists()"}},
        }
    },
    "joinTokens": {"$gid": {"$uid": {".read": False, ".write": is_me("$uid")}}},
    "groupTyping": {"$gid": {".read": member("$gid"), ".write": f"!newData.exists() && {member('$gid')}",
                              "$uid": {".write": f"{is_me('$uid')} && {member('$gid')}"}}},
    "groupCalls": {"$gid": {".read": member("$gid"), ".write": member("$gid")}},
    "groupCallRooms": {
        "$room": {
            ".read": f"data.child('groupId').isString() && {ROOM_OLD}",
            ".write": (f"(newData.exists() && newData.child('groupId').isString() && {ROOM_NEW})"
                       f" || (!newData.exists() && data.child('groupId').isString() && {ROOM_OLD})"),
        }
    },

    "callSessions": {
        "$id": {
            ".read": f"{SIGNED} && (!data.exists() || {CALL_PARTY})",
            ".write": f"{SIGNED} && ((!data.exists() && newData.child('caller').val() == {ME}) || (data.exists() && {CALL_PARTY}))",
        }
    },

    "stories": {"$uid": {".read": "auth != null", ".write": is_me("$uid"), ".indexOn": ["at"]}},
    "storyViews": {"$uid": {".read": is_me("$uid"), "$sid": {"$viewer": {".write": is_me("$viewer")}}}},

    "blocks": {"$uid": {".read": is_me("$uid"), ".write": is_me("$uid"), "$target": {".read": is_me("$target")}}},

    # 5 reports from different users block an account
    "reports": {
        ".read": ADMIN,  # the monitoring panel lists everyone who was reported
        "$target": {
            ".write": ADMIN,  # an admin can clear reports
            "count": {
                ".read": "auth != null",
                ".write": (f"{SIGNED} && newData.val() == (data.exists() ? data.val() : 0) + 1"
                           f" && !root.child('reports').child($target).child('by').child({ME}).exists()"
                           f" && newData.parent().child('by').child({ME}).exists()"),
            },
            "by": {
                "$r": {
                    ".read": is_me("$r"),
                    ".write": (f"{is_me('$r')} && !data.exists() && newData.exists()"
                               f" && newData.parent().parent().child('count').val()"
                               f" == (root.child('reports').child($target).child('count').exists() ? root.child('reports').child($target).child('count').val() : 0) + 1"),
                }
            },
        }
    },
}

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'database.rules.json')
with open(out, 'w') as f:
    json.dump({"rules": rules}, f, ensure_ascii=False, indent=2)
    f.write('\n')
print('written', os.path.normpath(out))

# Transition rules: the same paths, open to everyone except the root.
# Publish these first so already logged-in devices move to secure sessions without
# typing their code, then publish database.rules.json after a few days.
open_rules = {".read": False, ".write": False}
# Admin powers need a real session even during the transition
STRICT_DURING_MIGRATION = {'appAdmins', 'bans'}
ADMIN_READ = {'users', 'messages', 'groups', 'reports'}
for key, node in rules.items():
    if key.startswith('.'):
        continue
    child = {".read": True, ".write": True}
    for k, v in node.items():
        if k.startswith('$') and isinstance(v, dict) and '.indexOn' in v:
            child['.indexOn'] = v['.indexOn']
    if key in STRICT_DURING_MIGRATION:
        open_rules[key] = node
        continue
    entry = {"$x": child}
    if key == 'userIndex':
        entry['.read'] = True
    if key in ADMIN_READ:          # admins can enumerate these even during the transition
        entry['.read'] = ADMIN
    open_rules[key] = entry
out2 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'database.rules.migration.json')
with open(out2, 'w') as f:
    json.dump({"rules": open_rules}, f, ensure_ascii=False, indent=2)
    f.write('\n')
print('written', os.path.normpath(out2))
