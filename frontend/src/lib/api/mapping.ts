import * as DTO from '@/types/api';
import * as Domain from '@/types';

/**
 * MAPPING LAYER (SEMANTIC ONLY)
 * 
 * Functions to handle structural or semantic differences between API DTOs 
 * and Domain Models. Naming conventions (snake_case -> camelCase) are 
 * handled automatically by Axios interceptors.
 */

export function mapUserDTOToUser(dto: DTO.UserDTO): Domain.User {
    if (!dto) return {} as Domain.User;
    return {
        ...dto,
        // Semantic: ensure nulls are handled or fields renamed if domain differs
        affiliateCode: dto.affiliateCode ?? null,
    };
}

export function mapCategoryDTOToCategory(dto: DTO.CategoryDTO): Domain.Category {
    if (!dto) return {} as Domain.Category;
    return {
        ...dto,
        children: dto.children?.map(mapCategoryDTOToCategory),
    };
}

export function mapProductDTOToProduct(dto: DTO.ProductDTO): Domain.Product {
    if (!dto) return {} as Domain.Product;
    return {
        ...dto,
        vendorId: dto.vendor, // Semantic: rename 'vendor' to 'vendorId'
        category: dto.category ? {
            ...dto.category,
            // Default Boolean fields for nested minimal category
            isParent: false,
            isChild: true
        } : null,
        // images are already camelCase due to interceptor
    };
}

export function mapOrderDTOToOrder(dto: DTO.OrderDTO): Domain.Order {
    if (!dto) return {} as Domain.Order;
    return {
        ...dto,
        customer: typeof dto.customer === 'number' ? dto.customer : mapUserDTOToUser(dto.customer),
        items: dto.items?.map(item => ({
            ...item,
            product: item.productId, // Simplified
            price: parseFloat(item.price || '0'), // Semantic: string to number
            itemTotal: parseFloat(item.itemTotal || '0'), // Semantic: string to number
            productDetails: item.product ? mapProductDTOToProduct(item.product) : undefined
        })) || [],
        totalAmount: parseFloat(dto.totalAmount || '0'), // Semantic: string to number
        status: dto.status as Domain.OrderStatus,
        paymentMethod: dto.paymentMethod as Domain.PaymentMethod,
        paymentIntentId: dto.stripePaymentIntentId,
    };
}

export function mapReviewDTOToReview(dto: DTO.ReviewDTO): Domain.Review {
    return {
        ...dto,
        productId: 0, // Placeholder
        user: mapUserDTOToUser(dto.user),
        title: '',
        isVerifiedPurchase: false,
    };
}

export function mapAffiliateStatsDTOToStats(dto: DTO.AffiliateStatsDTO): Domain.AffiliateStats {
    if (!dto) return {} as Domain.AffiliateStats;
    return {
        ...dto,
        pendingCommission: parseFloat(dto.pendingCommission || '0'),
        approvedCommission: parseFloat(dto.approvedCommission || '0'),
        paidCommission: parseFloat(dto.paidCommission || '0'),
        totalSalesFromReferrals: parseFloat(dto.totalSalesFromReferrals || '0'),
    };
}

export function mapAffiliateBalanceDTOToBalance(dto: DTO.AffiliateBalanceDTO): Domain.AffiliateBalance {
    if (!dto) return {} as Domain.AffiliateBalance;
    return {
        balances: {
            pending: parseFloat(dto.balances?.pending || '0'),
            completed: parseFloat(dto.balances?.completed || '0'),
            approved: parseFloat(dto.balances?.approved || '0'),
            paid: parseFloat(dto.balances?.paid || '0'),
            cancelled: parseFloat(dto.balances?.cancelled || '0'),
        },
        payoutInfo: {
            ...dto.payoutInfo,
            availableForPayout: parseFloat(dto.payoutInfo?.availableForPayout || '0'),
            pendingPayouts: parseFloat(dto.payoutInfo?.pendingPayouts || '0'),
        },
    };
}

export function mapAdminDashboardStatsDTOToStats(dto: DTO.AdminDashboardStatsDTO): Domain.AdminDashboardStats {
    if (!dto) return {} as Domain.AdminDashboardStats;
    return {
        ...dto
    };
}
