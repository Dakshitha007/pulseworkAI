import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { workspaceApi } from "../api";
import "../styles/Card.css";

const Users = () => {
    const {
        workspaces = [],
        workspacesLoading = false,
        workspacesError = "",
    } = useOutletContext() || {};
    const [memberDirectory, setMemberDirectory] = useState({
        workspaceKey: "",
        members: [],
        error: "",
    });
    const workspaceKey = workspaces
        .map((workspace) => String(workspace._id ?? workspace.id))
        .sort()
        .join("|");

    useEffect(() => {
        let active = true;

        if (workspacesLoading || workspacesError || workspaces.length === 0) {
            return () => {
                active = false;
            };
        }

        Promise.all(
            workspaces.map((workspace) =>
                workspaceApi.getWorkspaceMembers(workspace._id ?? workspace.id)
            )
        )
            .then((responses) => {
                if (!active) return;

                const membersById = new Map();
                responses.forEach((response, index) => {
                    const workspaceName = workspaces[index].name;
                    (Array.isArray(response?.members) ? response.members : [])
                        .forEach((member) => {
                            const memberId = member.userId ?? member.email;
                            if (!memberId) return;

                            const key = String(memberId);
                            const existing = membersById.get(key);
                            if (existing) {
                                if (workspaceName) {
                                    existing.workspaceNames.add(workspaceName);
                                }
                                return;
                            }

                            membersById.set(key, {
                                ...member,
                                workspaceNames: new Set(
                                    workspaceName ? [workspaceName] : []
                                ),
                            });
                        });
                });

                setMemberDirectory({
                    workspaceKey,
                    members: Array.from(membersById.values()).map((member) => ({
                        ...member,
                        workspaceNames: Array.from(member.workspaceNames),
                    })),
                    error: "",
                });
            })
            .catch((error) => {
                if (!active) return;
                console.error("Failed to load workspace members:", error);
                setMemberDirectory({
                    workspaceKey,
                    members: [],
                    error: error.response?.status === 401
                        ? "Authentication failed. Please log in again."
                        : error.response?.data?.message ||
                          "Failed to load workspace members.",
                });
            });

        return () => {
            active = false;
        };
    }, [workspaceKey, workspaces, workspacesError, workspacesLoading]);

    const isCurrentWorkspaceData =
        memberDirectory.workspaceKey === workspaceKey;
    const error = workspacesError || (
        !workspacesLoading && isCurrentWorkspaceData
            ? memberDirectory.error
            : ""
    );
    const loading = workspacesLoading || (
        workspaces.length > 0 &&
        !workspacesError &&
        !isCurrentWorkspaceData
    );
    const visibleMembers =
        !loading && !error && workspaces.length > 0
            ? memberDirectory.members
            : [];

    return (
        <section className="tasks-container">
            <div className="tasks-header">
                <div>
                    <h1>Users</h1>
                    <p className="tasks-subtitle">
                        Members in your workspaces
                    </p>
                </div>
            </div>

            {loading && (
                <p className="task-message">Loading workspace members...</p>
            )}
            {error && <p className="task-error">{error}</p>}
            {!loading && !error && visibleMembers.length === 0 && (
                <p className="task-message">
                    {workspaces.length === 0
                        ? "Create or join a workspace to see its members here."
                        : "No workspace members found."}
                </p>
            )}

            <div className="tasks-grid">
                {visibleMembers.map((member) => (
                    <article
                        key={String(member.userId ?? member.email)}
                        className="task-card"
                    >
                        <div className="task-card-header">
                            <h2>{member.name || member.email}</h2>
                        </div>
                        <p className="task-meta">Email: {member.email}</p>
                        <p className="task-meta">
                            Workspaces: {member.workspaceNames.join(", ")}
                        </p>
                    </article>
                ))}
            </div>
        </section>
    );
};

export default Users;
