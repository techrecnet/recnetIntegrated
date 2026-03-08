import { gql } from "@apollo/client";
import { apolloClient } from "../../../app/apollo";
import type { INotification } from "../types";

export const GET_MY_NOTIFICATIONS = gql`
  query MyNotifications($limit: Int, $unreadOnly: Boolean) {
    myNotifications(limit: $limit, unreadOnly: $unreadOnly) {
      id
      userId
      type
      title
      message
      data
      isRead
      createdAt
    }
  }
`;

export const MARK_NOTIFICATION_READ = gql`
  mutation MarkNotificationRead($id: ID!) {
    markNotificationRead(id: $id) {
      id
      userId
      type
      title
      message
      data
      isRead
      createdAt
    }
  }
`;

export const MARK_ALL_NOTIFICATIONS_READ = gql`
  mutation MarkAllNotificationsRead {
    markAllNotificationsRead
  }
`;

export const notificationsService = {
  async getMyNotifications(limit = 10, unreadOnly = false): Promise<INotification[]> {
    const { data } = await apolloClient.query({
      query: GET_MY_NOTIFICATIONS,
      variables: { limit, unreadOnly },
      fetchPolicy: "network-only"
    });
    return data.myNotifications as INotification[];
  },

  async markNotificationRead(id: string): Promise<INotification> {
    const { data } = await apolloClient.mutate({
      mutation: MARK_NOTIFICATION_READ,
      variables: { id }
    });
    return data?.markNotificationRead as INotification;
  },

  async markAllNotificationsRead(): Promise<number> {
    const { data } = await apolloClient.mutate({
      mutation: MARK_ALL_NOTIFICATIONS_READ
    });
    return data?.markAllNotificationsRead ?? 0;
  }
};
