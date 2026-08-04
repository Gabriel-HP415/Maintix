package com.maintix.realtime;

import com.maintix.workorder.WorkOrder;
import com.maintix.workorder.WorkOrderDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;

@Component
@Slf4j
public class RealtimeNotifier {

    private final SimpMessagingTemplate broker;

    public RealtimeNotifier(SimpMessagingTemplate broker) { this.broker = broker; }

    public void workOrderChanged(WorkOrder w, String action) {
        try {
            broker.convertAndSend("/topic/work-orders",
                Map.of("action", action, "workOrder", WorkOrderDto.from(w)));
        } catch (Exception e) {
            log.warn("Realtime broadcast failed: {}", e.getMessage());
        }
    }

    public void notifyUser(UUID userId, String title, String message, String linkUrl) {
        try {
            broker.convertAndSendToUser(userId.toString(), "/queue/notifications",
                Map.of("title", title, "message", message, "linkUrl", linkUrl == null ? "" : linkUrl));
        } catch (Exception e) {
            log.warn("Realtime notify failed: {}", e.getMessage());
        }
    }

    public void broadcastDashboard(Object payload) {
        try {
            broker.convertAndSend("/topic/dashboard", payload);
        } catch (Exception e) {
            log.warn("Realtime dashboard broadcast failed: {}", e.getMessage());
        }
    }
}