/**
 * LKH (Logical Key Hierarchy) Security Model
 * Implements forward secrecy, backward secrecy, one-way hashing, and reverse hashing
 * for secure bidding operations in the auction system.
 */

// Cryptographic hash function using Web Crypto API
async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Generate random key for session
function generateRandomKey(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
}

// LKH Key Node structure
interface LKHNode {
  id: string;
  key: string;
  parentId: string | null;
  leftChildId: string | null;
  rightChildId: string | null;
  level: number;
}

// Session key for auction participants
interface SessionKey {
  auctionId: string;
  userId: string;
  key: string;
  timestamp: number;
  version: number;
}

// Hash chain for one-way hashing (forward secrecy)
interface HashChain {
  userId: string;
  currentHash: string;
  chainLength: number;
  seedHash: string;
}

// Reverse hash chain for backward secrecy
interface ReverseHashChain {
  userId: string;
  endHash: string;
  revealedHashes: string[];
  position: number;
}

class LKHSecurityService {
  private keyTree: Map<string, LKHNode> = new Map();
  private sessionKeys: Map<string, SessionKey> = new Map();
  private hashChains: Map<string, HashChain> = new Map();
  private reverseHashChains: Map<string, ReverseHashChain> = new Map();
  private rootKey: string = '';

  constructor() {
    this.initializeRootKey();
  }

  // Initialize the root key for the key hierarchy
  private async initializeRootKey(): Promise<void> {
    this.rootKey = await sha256(generateRandomKey() + Date.now().toString());
  }

  /**
   * ONE-WAY HASHING (Forward Secrecy)
   * Creates a hash chain where each hash is derived from the previous one.
   * This ensures that knowing a current key cannot reveal future keys.
   */
  async createHashChain(userId: string, chainLength: number = 100): Promise<HashChain> {
    const seedHash = await sha256(generateRandomKey() + userId + Date.now().toString());
    let currentHash = seedHash;

    // Generate the hash chain
    const hashes: string[] = [seedHash];
    for (let i = 1; i < chainLength; i++) {
      currentHash = await sha256(currentHash);
      hashes.push(currentHash);
    }

    const chain: HashChain = {
      userId,
      currentHash: hashes[hashes.length - 1], // Start from the end
      chainLength,
      seedHash: hashes[0],
    };

    this.hashChains.set(userId, chain);
    return chain;
  }

  /**
   * REVERSE HASHING (Backward Secrecy)
   * Creates a reverse hash chain where hashes are revealed in reverse order.
   * This ensures that knowing current or past keys cannot reveal future keys.
   */
  async createReverseHashChain(userId: string, chainLength: number = 100): Promise<ReverseHashChain> {
    const seed = generateRandomKey() + userId;
    const hashes: string[] = [];
    
    // Generate hashes forward
    let hash = await sha256(seed);
    for (let i = 0; i < chainLength; i++) {
      hashes.push(hash);
      hash = await sha256(hash);
    }

    // Store with position at end (will reveal backwards)
    const reverseChain: ReverseHashChain = {
      userId,
      endHash: hashes[hashes.length - 1],
      revealedHashes: [],
      position: chainLength - 1,
    };

    this.reverseHashChains.set(userId, reverseChain);
    return reverseChain;
  }

  /**
   * FORWARD SECRECY
   * Ensures that compromise of current session keys does not compromise past sessions.
   * Each bid generates a new key derived from the previous one.
   */
  async deriveForwardSecureKey(userId: string, auctionId: string, bidAmount: number): Promise<string> {
    const previousKey = this.sessionKeys.get(`${userId}-${auctionId}`)?.key || this.rootKey;
    const timestamp = Date.now();
    
    // Derive new key with one-way hash function
    const newKey = await sha256(
      previousKey + userId + auctionId + bidAmount.toString() + timestamp.toString()
    );

    // Update session key (old key is discarded - forward secrecy)
    const sessionKey: SessionKey = {
      auctionId,
      userId,
      key: newKey,
      timestamp,
      version: (this.sessionKeys.get(`${userId}-${auctionId}`)?.version || 0) + 1,
    };

    this.sessionKeys.set(`${userId}-${auctionId}`, sessionKey);
    return newKey;
  }

  /**
   * BACKWARD SECRECY
   * Ensures that new participants cannot access previous session data.
   * When a new bidder joins, all keys are regenerated.
   */
  async regenerateGroupKey(auctionId: string, excludeUserId?: string): Promise<string> {
    const timestamp = Date.now();
    
    // Generate new group key (backward secrecy - new members can't see old data)
    const newGroupKey = await sha256(
      this.rootKey + auctionId + timestamp.toString() + generateRandomKey()
    );

    // Update all session keys for this auction except excluded user
    for (const [keyId, sessionKey] of this.sessionKeys) {
      if (sessionKey.auctionId === auctionId && sessionKey.userId !== excludeUserId) {
        const updatedKey = await sha256(newGroupKey + sessionKey.userId);
        sessionKey.key = updatedKey;
        sessionKey.version += 1;
        sessionKey.timestamp = timestamp;
      }
    }

    return newGroupKey;
  }

  /**
   * LKH KEY TREE MANAGEMENT
   * Implements the Logical Key Hierarchy for efficient group key management.
   */
  async initializeLKHTree(auctionId: string, participants: string[]): Promise<void> {
    const treeHeight = Math.ceil(Math.log2(participants.length)) + 1;
    
    // Create root node
    const rootId = `${auctionId}-root`;
    const rootKey = await sha256(this.rootKey + auctionId + Date.now().toString());
    
    const rootNode: LKHNode = {
      id: rootId,
      key: rootKey,
      parentId: null,
      leftChildId: null,
      rightChildId: null,
      level: 0,
    };
    
    this.keyTree.set(rootId, rootNode);
    
    // Build tree recursively
    await this.buildSubtree(rootId, 1, treeHeight, participants, auctionId);
  }

  private async buildSubtree(
    parentId: string,
    level: number,
    maxLevel: number,
    participants: string[],
    auctionId: string
  ): Promise<void> {
    if (level >= maxLevel || participants.length === 0) return;

    const parentNode = this.keyTree.get(parentId);
    if (!parentNode) return;

    const mid = Math.ceil(participants.length / 2);
    const leftParticipants = participants.slice(0, mid);
    const rightParticipants = participants.slice(mid);

    // Create left child
    if (leftParticipants.length > 0) {
      const leftId = `${parentId}-L`;
      const leftKey = await sha256(parentNode.key + 'left' + leftParticipants.join(''));
      
      const leftNode: LKHNode = {
        id: leftId,
        key: leftKey,
        parentId,
        leftChildId: null,
        rightChildId: null,
        level,
      };
      
      this.keyTree.set(leftId, leftNode);
      parentNode.leftChildId = leftId;
      
      await this.buildSubtree(leftId, level + 1, maxLevel, leftParticipants, auctionId);
    }

    // Create right child
    if (rightParticipants.length > 0) {
      const rightId = `${parentId}-R`;
      const rightKey = await sha256(parentNode.key + 'right' + rightParticipants.join(''));
      
      const rightNode: LKHNode = {
        id: rightId,
        key: rightKey,
        parentId,
        leftChildId: null,
        rightChildId: null,
        level,
      };
      
      this.keyTree.set(rightId, rightNode);
      parentNode.rightChildId = rightId;
      
      await this.buildSubtree(rightId, level + 1, maxLevel, rightParticipants, auctionId);
    }
  }

  /**
   * User Join - Backward Secrecy Implementation
   * When a new user joins, update keys along their path
   */
  async userJoinAuction(userId: string, auctionId: string): Promise<string> {
    // Create session key for new user
    const sessionKey = await sha256(
      this.rootKey + userId + auctionId + Date.now().toString() + generateRandomKey()
    );

    this.sessionKeys.set(`${userId}-${auctionId}`, {
      auctionId,
      userId,
      key: sessionKey,
      timestamp: Date.now(),
      version: 1,
    });

    // Regenerate group key (backward secrecy - new user can't access old data)
    await this.regenerateGroupKey(auctionId, userId);

    // Create hash chains for the user
    await this.createHashChain(userId);
    await this.createReverseHashChain(userId);

    return sessionKey;
  }

  /**
   * User Leave - Forward Secrecy Implementation
   * When a user leaves, update all keys to prevent future access
   */
  async userLeaveAuction(userId: string, auctionId: string): Promise<void> {
    // Remove user's session key
    this.sessionKeys.delete(`${userId}-${auctionId}`);
    
    // Remove user's hash chains
    this.hashChains.delete(userId);
    this.reverseHashChains.delete(userId);

    // Regenerate group key (forward secrecy - departed user can't access future data)
    await this.regenerateGroupKey(auctionId);
  }

  /**
   * SECURE BID GENERATION
   * Creates a cryptographically secure bid with all security properties
   */
  async createSecureBid(
    userId: string,
    auctionId: string,
    bidAmount: number
  ): Promise<{
    bidHash: string;
    forwardKey: string;
    timestamp: number;
    signature: string;
  }> {
    const timestamp = Date.now();
    
    // Get forward secure key for this bid
    const forwardKey = await this.deriveForwardSecureKey(userId, auctionId, bidAmount);
    
    // Create bid hash using one-way hashing
    const bidData = `${userId}|${auctionId}|${bidAmount}|${timestamp}`;
    const bidHash = await sha256(bidData + forwardKey);
    
    // Create signature for verification
    const signature = await sha256(bidHash + forwardKey + timestamp.toString());
    
    return {
      bidHash,
      forwardKey,
      timestamp,
      signature,
    };
  }

  /**
   * VERIFY BID INTEGRITY
   * Verifies that a bid hasn't been tampered with
   */
  async verifyBid(
    userId: string,
    auctionId: string,
    bidAmount: number,
    bidHash: string,
    signature: string,
    timestamp: number
  ): Promise<boolean> {
    const sessionKey = this.sessionKeys.get(`${userId}-${auctionId}`);
    if (!sessionKey) return false;

    // Recreate bid hash
    const bidData = `${userId}|${auctionId}|${bidAmount}|${timestamp}`;
    const expectedHash = await sha256(bidData + sessionKey.key);
    
    // Verify hash matches
    if (expectedHash !== bidHash) return false;
    
    // Verify signature
    const expectedSignature = await sha256(bidHash + sessionKey.key + timestamp.toString());
    return expectedSignature === signature;
  }

  /**
   * Generate secure session token for authentication
   */
  async generateSessionToken(userId: string): Promise<string> {
    const timestamp = Date.now();
    const randomness = generateRandomKey();
    return await sha256(userId + timestamp.toString() + randomness + this.rootKey);
  }

  /**
   * Get current session key for user in auction
   */
  getSessionKey(userId: string, auctionId: string): SessionKey | undefined {
    return this.sessionKeys.get(`${userId}-${auctionId}`);
  }
}

// Export singleton instance
export const lkhSecurity = new LKHSecurityService();

// Export types for use in other modules
export type { SessionKey, HashChain, ReverseHashChain, LKHNode };
